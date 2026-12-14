package com.tor.kotlin.spring.backend.controllers

import com.fasterxml.jackson.annotation.JsonInclude
import com.fasterxml.jackson.databind.ObjectMapper
import com.tor.kotlin.spring.backend.BackendApplication
import com.tor.kotlin.spring.backend.jaas.model.LoginUser
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.json.JacksonJsonParser
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.test.context.junit4.SpringRunner
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders
import org.springframework.test.web.servlet.result.MockMvcResultHandlers
import org.springframework.test.web.servlet.result.MockMvcResultMatchers
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional

/**
 * Security/contract test for the gradebook endpoint.
 *
 * Unlike [MarkControllerTest], MockMvc is configured by Spring Boot, so the
 * Spring Security filter chain (and the JWT filter) is really applied.
 */
@RunWith(SpringRunner::class)
@SpringBootTest(classes = [BackendApplication::class])
@AutoConfigureMockMvc
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class GradebookControllerTest {

    @Autowired
    private lateinit var mockMvc: MockMvc

    private val gradebookUrl =
            "http://localhost:8080/api/mark/rest/v199/subjects/1/lessontypes/1/psgs/1/gradebook"

    @Test
    fun getGradebook_GivenNoToken_thenUnauthorized() {
        mockMvc.perform(MockMvcRequestBuilders.get(gradebookUrl))
                .andDo(MockMvcResultHandlers.print())
                .andExpect(MockMvcResultMatchers.status().isUnauthorized())
    }

    @Test
    fun getGradebook_GivenToken_thenReturnsTable() {
        val accessToken = obtainAccessToken("forTest", "testpass")
        assertNotNull(accessToken)
        assertTrue(accessToken!!.isNotEmpty())

        mockMvc.perform(MockMvcRequestBuilders
                .get(gradebookUrl)
                .header(HttpHeaders.AUTHORIZATION, "Bearer $accessToken")
                .contentType(MediaType.APPLICATION_JSON_UTF8))
                .andDo(MockMvcResultHandlers.print())
                .andExpect(MockMvcResultMatchers.status().isOk)
                .andExpect(MockMvcResultMatchers.content().contentType(MediaType.APPLICATION_JSON_UTF8))
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons").isArray)
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons[0].absentField").exists())
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons[0].absentValue").exists())
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons[0].grades").isArray)
                .andExpect(MockMvcResultMatchers.jsonPath("$.students").isArray)
                .andExpect(MockMvcResultMatchers.jsonPath("$.students[0].values").exists())
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons[0].absentField")
                        .value(org.hamcrest.Matchers.containsString("/")))
                .andExpect(MockMvcResultMatchers.jsonPath("$.lessons[0].grades[0].field")
                        .value(org.hamcrest.Matchers.containsString("/")))
                .andExpect(MockMvcResultMatchers.jsonPath("$.meta.subject.id").value(1))
                .andExpect(MockMvcResultMatchers.jsonPath("$.meta.subject.name").exists())
    }

    @Throws(Exception::class)
    private fun obtainAccessToken(username: String, password: String): String? {
        val request = MockMvcRequestBuilders
                .post("http://localhost:8080/api/auth/signin")
                .content(convertObjectToJsonString(LoginUser(username, password)))
                .contentType(MediaType.APPLICATION_JSON_UTF8)
        val result = mockMvc.perform(request)
                .andDo(MockMvcResultHandlers.print())
                .andExpect(MockMvcResultMatchers.content().contentType(MediaType.APPLICATION_JSON_UTF8))
                .andExpect(MockMvcResultMatchers.status().isOk)
        val resultString = result.andReturn().response.contentAsString
        val jsonParser = JacksonJsonParser()
        return jsonParser.parseMap(resultString)["accessToken"].toString()
    }

    @Throws(Exception::class)
    private fun convertObjectToJsonString(`object`: Any): String {
        val mapper = ObjectMapper()
        mapper.setSerializationInclusion(JsonInclude.Include.NON_NULL)
        return mapper.writeValueAsString(`object`)
    }
}
