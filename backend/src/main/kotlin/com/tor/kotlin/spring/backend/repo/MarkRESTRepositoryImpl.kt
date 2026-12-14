package com.tor.kotlin.spring.backend.repo

import com.tor.kotlin.spring.backend.jaas.model.*
import org.slf4j.LoggerFactory
import java.util.*

class MarkRESTRepositoryImpl : MarkRESTRepository {
    override fun setHandsontableMark(hid: Int, sid: Int, ltid: Int, psgid: Int, dto: SaveMarkDTO): Boolean {
        logger.info("$hid, $sid, $ltid, $psgid, $dto")
        return true;
    }

    val pz = Pair(1, "Pz")
    val lecture = Pair(2, "Lecture")
    val lab = Pair(3, "Lab")

    var dataMap: Map<Pair<Int, String>, List<Pair<Int, String>>> = mapOf(
            (Pair(1, "Хвостопадство") to listOf(pz)),
            (Pair(2, "Хвосторубство") to listOf(lecture, pz)),
            (Pair(3, "Зельеварение") to listOf(lecture, lab, pz))
    )

    override fun getHandsontable(humanId: Int, subjId: Int, lessonTypeId: Int, psgId: Int): String =
            this::class.java.classLoader.getResource("handsontable.json").readText()

    override fun getGradebook(humanId: Int, subjId: Int, lessonTypeId: Int, psgId: Int): GradebookDTO {
        // The demo backend serves the real production snapshot converted by the
        // same algorithm that has to be added to the ECWO server. It keeps the
        // legacy `seId/tocId` field codes, fractional marks and attendance.
        val json = this::class.java.classLoader.getResource(HANDSONTABLE_RESOURCE)?.readText()
                ?: throw IllegalStateException("$HANDSONTABLE_RESOURCE is not found in the classpath")

        val dto = HandsontableGradebookConverter.fromJson(json)

        // The demo table is static, so meta is filled from the current selection.
        dto.meta = GradebookMetaDTO(
                subject = NamedRefDTO(subjId, subjectName(subjId)),
                lessonType = NamedRefDTO(lessonTypeId, lessonTypeName(lessonTypeId)),
                group = NamedRefDTO(psgId, groupName(psgId)),
                semester = SemesterDTO(DEMO_YEAR, DEMO_SEMESTER)
        )

        return dto
    }

    private fun subjectName(id: Int): String = dataMap.keys
            .firstOrNull { it.first == id }?.second ?: "Предмет $id"

    private fun lessonTypeName(id: Int): String = dataMap.values
            .flatten()
            .firstOrNull { it.first == id }?.second ?: "Заняття $id"

    private fun groupName(id: Int): String = GROUPS
            .firstOrNull { it.first == id }?.second ?: "Група $id"


    override fun getSubjects(humanId: Int): List<Pair<Int, String>> = dataMap.keys.toList().sortedBy { it.second }

    override fun getLessonTyps(humanId: Int, subjId: Int): List<Pair<Int, String>> = dataMap.entries
            .filter { it.key.first == subjId }
            .flatMap { it.value }
            .sortedBy { it.second }
//            Arrays.asList(Pair(2, "testLT"))

    override fun getPSGs(humanId: Int, subjId: Int, lessonTypeId: Int): List<Pair<Int, String>> {
        val sliz = Pair(1, "Слизерин")
        val griff = Pair(2, "Гриффиндор")
        val puf = Pair(3, "Пуффендуй")
        val kog = Pair(4, "Когтевран")

        return when (Pair(subjId, lessonTypeId)) {
            Pair(1, 1) -> Arrays.asList(sliz, griff)
            Pair(2, 1), Pair(2, 2) -> Arrays.asList(sliz, puf, kog)
            else -> Arrays.asList(sliz, griff, puf, kog)
        }.sortedBy { it.second }
    }

    companion object {
        private const val HANDSONTABLE_RESOURCE = "handsontable.json"
        private const val DEMO_YEAR = "2026/2027"
        private const val DEMO_SEMESTER = 1
        private val logger = LoggerFactory.getLogger(MarkRESTRepositoryImpl::class.java)
        private val GROUPS = listOf(
                Pair(1, "Слизерин"),
                Pair(2, "Гриффиндор"),
                Pair(3, "Пуффендуй"),
                Pair(4, "Когтевран")
        )
    }
}