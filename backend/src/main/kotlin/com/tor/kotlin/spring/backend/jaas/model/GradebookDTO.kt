package com.tor.kotlin.spring.backend.jaas.model

import com.fasterxml.jackson.annotation.JsonProperty
import java.io.Serializable

/**
 * Contract of the gradebook table (GET .../psgs/{psgid}/gradebook).
 *
 * A cell field is the legacy code "scheduleElementId/typeOfControlId"
 * (for example "1617276/242"), i.e. exactly the value the old Handsontable
 * JSON keeps in its "col" map. It is therefore also the "prop" of the
 * unchanged save endpoint (POST .../handsontable).
 */
data class NamedRefDTO(
        @JsonProperty("id") var id: Int? = null,
        @JsonProperty("name") var name: String? = null
) : Serializable

data class SemesterDTO(
        @JsonProperty("year") var year: String? = null,
        @JsonProperty("term") var term: Int? = null
) : Serializable

data class GradebookMetaDTO(
        @JsonProperty("subject") var subject: NamedRefDTO? = null,
        @JsonProperty("lessonType") var lessonType: NamedRefDTO? = null,
        @JsonProperty("group") var group: NamedRefDTO? = null,
        @JsonProperty("semester") var semester: SemesterDTO? = null
) : Serializable

data class GradeColumnDTO(
        @JsonProperty("field") var field: String? = null,
        @JsonProperty("label") var label: String? = null,
        @JsonProperty("max") var max: Int? = null
) : Serializable

data class LessonDTO(
        @JsonProperty("id") var id: String? = null,
        @JsonProperty("label") var label: String? = null,
        @JsonProperty("date") var date: String? = null,
        @JsonProperty("pair") var pair: Int? = null,
        @JsonProperty("absentField") var absentField: String? = null,
        @JsonProperty("absentValue") var absentValue: String? = null,
        @JsonProperty("grades") var grades: List<GradeColumnDTO> = ArrayList()
) : Serializable

data class StudentDTO(
        @JsonProperty("id") var id: Int? = null,
        @JsonProperty("fullName") var fullName: String? = null,
        @JsonProperty("values") var values: Map<String, Any?> = LinkedHashMap()
) : Serializable

data class GradebookDTO(
        @JsonProperty("meta") var meta: GradebookMetaDTO? = null,
        @JsonProperty("lessons") var lessons: List<LessonDTO> = ArrayList(),
        @JsonProperty("students") var students: List<StudentDTO> = ArrayList()
) : Serializable
