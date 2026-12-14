package com.tor.kotlin.spring.backend.repo

import org.junit.Assert.*
import org.junit.Test

/**
 * Checks the conversion of the real production Handsontable snapshot into the
 * semantic gradebook contract (lessons, legacy field codes, attendance).
 */
class HandsontableGradebookConverterTest {

    private val dto = HandsontableGradebookConverter.fromJson(
            this::class.java.classLoader.getResource("handsontable.json").readText()
    )

    @Test
    fun lessons_areGroupedByScheduleElement() {
        assertEquals(14, dto.lessons.size)

        val first = dto.lessons[0]
        assertEquals("1617276", first.id)
        assertEquals("05.09 п.№ 2", first.label)
        assertEquals(2, first.pair)
        assertEquals("1617276/21", first.absentField)
        assertEquals("H  H", first.absentValue)
        assertEquals(1, first.grades.size)
        assertEquals("1617276/242", first.grades[0].field)
        assertEquals("АктРобПар", first.grades[0].label)
        assertNull(first.grades[0].max)
    }

    @Test
    fun lessonWithSeveralMarksKeepsThemInColumnOrder() {
        val lesson = dto.lessons.first { it.id == "1629428" }

        assertEquals("25.10 п.№ 3", lesson.label)
        assertEquals(listOf("1629428/204", "1629428/242"), lesson.grades.map { it.field })
        assertEquals(listOf("Колокв", "АктРобПар"), lesson.grades.map { it.label })
    }

    @Test
    fun attendanceOnlyLessonsHaveNoGrades() {
        val lesson = dto.lessons.first { it.id == "1629431" }

        assertNotNull(lesson.absentField)
        assertTrue(lesson.grades.isEmpty())
    }

    @Test
    fun studentsKeepNamesMarksAndBooleanAttendance() {
        assertEquals(20, dto.students.size)

        val student = dto.students[0]
        assertEquals(374328, student.id)
        assertEquals("Драко Люциус Малфой", student.fullName)
        assertEquals(true, student.values["1617276/21"])
        assertEquals(10, student.values["1617276/242"])
        // Fractional marks are kept as numbers, not strings.
        assertEquals(6.8, student.values["1629428/204"])
    }

    @Test
    fun calculatedTailColumnsAreSkipped() {
        assertFalse(dto.students[0].values.containsKey("sas49"))
        assertFalse(dto.students[0].values.containsKey("count50"))
        assertFalse(dto.students[0].values.containsKey("sum51"))

        assertTrue(dto.lessons.none { lesson ->
            lesson.grades.any { it.field == "sas49" || it.field == "count50" || it.field == "sum51" }
        })
    }
}
