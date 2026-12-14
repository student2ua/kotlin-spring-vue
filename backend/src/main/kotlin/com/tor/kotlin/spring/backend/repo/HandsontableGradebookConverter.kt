package com.tor.kotlin.spring.backend.repo

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import com.tor.kotlin.spring.backend.jaas.model.GradeColumnDTO
import com.tor.kotlin.spring.backend.jaas.model.GradebookDTO
import com.tor.kotlin.spring.backend.jaas.model.LessonDTO
import com.tor.kotlin.spring.backend.jaas.model.StudentDTO

/**
 * Converts the legacy Handsontable payload of the production server
 * (`GET .../psgs/{psgid}/handsontable`) into the semantic gradebook contract.
 *
 * It is the Kotlin reference implementation of the conversion that has to be
 * added to the ECWO production server (next to `MarkJsonUtil`). Grade fields
 * keep the legacy code `scheduleElementId/typeOfControlId`, so the existing
 * save endpoint (`POST .../handsontable`) works unchanged.
 *
 * The demo backend feeds this converter with the real production snapshot
 * `handsontable.json`, so local development and e2e tests use real codes.
 */
object HandsontableGradebookConverter {
    /**
     * Canonical attendance value written when a teacher marks a pair as
     * missed. In the legacy dropdown only "H  H" (MARK = 3) is used in
     * practice; the server accepts it and deletes the row for "".
     */
    const val ABSENT_VALUE = "H  H"

    private val mapper = ObjectMapper()

    private class CellColumn(
            val index: Int,
            val data: String,
            val field: String,
            val attendance: Boolean
    )

    fun fromJson(json: String): GradebookDTO = fromNode(mapper.readTree(json))

    private fun fromNode(root: JsonNode): GradebookDTO {
        val columns = root.path("columns")
        val headers = root.path("nestedHeaders")
        val topHeader = headers.path(0)
        val subHeader = headers.path(1)
        val codes = root.path("col")

        val lessons = ArrayList<LessonDTO>()
        val lessonCells = ArrayList<List<CellColumn>>()

        // A is always the student name column, so lessons start at B.
        var cursor = 1
        for (headerIndex in 1 until topHeader.size()) {
            val header = topHeader.get(headerIndex)
            val label = if (header.isObject) {
                header.path("label").asText("")
            } else {
                header.asText("")
            }
            val span = if (header.isObject) header.path("colspan").asInt(1) else 1
            val end = Math.min(cursor + span, columns.size())

            val cells = ArrayList<CellColumn>()
            var attendanceSeen = false
            for (index in cursor until end) {
                val data = columns.path(index).path("data").asText("")
                val code = codes.path(data)
                // Columns without a legacy code (A, sas49, count50, sum51) are
                // not editable through the save endpoint and are skipped.
                if (data.isEmpty() || !code.isTextual || code.asText().isEmpty()) continue

                val isDropdown = "dropdown" == columns.path(index).path("type").asText("")
                val attendance = isDropdown && !attendanceSeen
                if (attendance) attendanceSeen = true
                cells.add(CellColumn(index, data, code.asText(), attendance))
            }

            if (cells.isNotEmpty()) {
                val attendanceCell = cells.firstOrNull { it.attendance }
                val grades = cells
                        .filter { !it.attendance }
                        .map {
                            GradeColumnDTO(
                                    field = it.field,
                                    label = gradeLabel(subHeader, it.index, label),
                                    // The legacy payload has no per-column maximum;
                                    // the UI falls back to its default (99).
                                    max = null
                            )
                        }

                val lessonId = (attendanceCell?.field ?: grades.first().field)
                        ?.substringBefore('/') ?: "L${lessons.size + 1}"

                lessons.add(LessonDTO(
                        id = lessonId,
                        label = label,
                        // The legacy payload has no date; the ECWO
                        // implementation must fill it from ScheduleElement.
                        pair = parsePair(label),
                        absentField = attendanceCell?.field,
                        absentValue = if (attendanceCell != null) ABSENT_VALUE else null,
                        grades = grades
                ))
                lessonCells.add(cells)
            }

            cursor += span
        }

        return GradebookDTO(
                lessons = lessons,
                students = readStudents(root, columns, lessonCells)
        )
    }

    private fun readStudents(
            root: JsonNode,
            columns: JsonNode,
            lessonCells: List<List<CellColumn>>
    ): List<StudentDTO> {
        val table = root.path("tabledata")
        val rows = root.path("rows")
        val students = ArrayList<StudentDTO>(table.size())

        for (rowIndex in 0 until table.size()) {
            val record = table.get(rowIndex)
            val values = LinkedHashMap<String, Any?>()

            for (cells in lessonCells) {
                for (cell in cells) {
                    val raw = record.path(cell.data)
                    if (cell.attendance) {
                        // The production view maps MARK 1/2/3 to "- H", "H -",
                        // "H  H"; all of them mean "missed the pair".
                        if (isAbsent(raw)) values[cell.field] = true
                    } else {
                        val mark = toMark(raw)
                        if (mark != null) values[cell.field] = mark
                    }
                }
            }

            val studentId = if (rowIndex < rows.size()) {
                rows.get(rowIndex).asInt()
            } else {
                rowIndex + 1
            }

            students.add(StudentDTO(
                    id = studentId,
                    fullName = record.path("A").asText(""),
                    values = values
            ))
        }

        return students
    }

    /**
     * The legacy JSON renders attendance through getViewAttendance():
     * "" (no row), "- H" (1), "H -" (2), "H  H" (3). "error" is the
     * defensive default for MARK = 0 and must mean "no absence".
     */
    private fun isAbsent(node: JsonNode): Boolean {
        if (node == null || node.isNull || node.isMissingNode) return false
        if (node.isNumber) return node.asInt() > 0

        val text = node.asText("").trim()
        if (text.isEmpty() || "0" == text || "error".equals(text, ignoreCase = true)) {
            return false
        }
        return true
    }

    private fun toMark(node: JsonNode): Number? {
        if (node == null || node.isNull || node.isMissingNode) return null

        if (node.isNumber) return normalize(node.asDouble())

        // TCM marks are stored as Double, but the legacy view can send text.
        val text = node.asText("").trim().replace(',', '.')
        if (text.isEmpty()) return null
        val value = text.toDoubleOrNull() ?: return null
        return normalize(value)
    }

    private fun normalize(value: Double): Number {
        val rounded = Math.round(value * 100.0) / 100.0
        return if (rounded == Math.floor(rounded)) rounded.toInt() else rounded
    }

    private fun gradeLabel(subHeader: JsonNode, index: Int, fallback: String): String {
        if (index < subHeader.size()) {
            val text = subHeader.get(index).asText("").trim()
            if (text.isNotEmpty()) return text
        }
        return fallback
    }

    private fun parsePair(label: String): Int? {
        val match = Regex("""п\.\s*№\s*(\d+)""").find(label) ?: return null
        return match.groupValues[1].toIntOrNull()
    }
}
