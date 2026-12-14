## Kotlin + Spring Boot + Vue.js
- [backend](./backend/readme.md) Kotlin 1.2.71,  SpringBoot 2.1.3 , Spring v5.1.5
- [frontend3](./frontend3/README.md) Vue 3 + Vite (основний SPA)
- [frontend](./frontend/README.md) Vue 2 (legacy, не входить у Maven reactor)

### for start
`mvn clean install -DskipTests`

`mvn --projects backend spring-boot:run`

#### start in develop mode
- backend: `mvn --projects backend spring-boot:run`
- frontend3: `cd frontend3`, `npm install`, `npm run dev`
- open http://localhost:5173/ (dev) або http://localhost:8080/openAPI/ (після збірки)

### to read
- [Vue Creating a Project](https://cli.vuejs.org/guide/creating-a-project.html)
- [Веб-приложение на Kotlin + Spring Boot + Vue.js](https://habr.com/ru/post/467161/)
- [продлжение](https://habr.com/ru/post/482222/)
- [Оригинал](https://github.com/jonashackt/spring-boot-vuejs)
- https://github.com/DrLeprechaun/kotlin-spring-vue
- https://github.com/DrLeprechaun/kotlin-spring-vue-gradle
- https://auth0.com/blog/vuejs-spring-boot-kotlin-and-graphql-building-modern-apps-part-1/
- https://github.com/szerhusenBC/jwt-spring-security-demo
- [Using JWT with Spring Security OAuth](https://www.baeldung.com/spring-security-oauth-jwt)
- https://github.com/callicoder/spring-boot-react-oauth2-social-login-demo
- https://www.programcreek.com/java-api-examples/?code=Erudika/para/para-master/para-server/src/main/java/com/erudika/para/security/SecurityUtils.java
- https://github.com/Snailclimb/spring-security-jwt-guide
- https://www.programcreek.com/java-api-examples/?code=Erudika/para/para-master/para-server/src/main/java/com/erudika/para/security/SecurityUtils.java
- [Spring Boot Change Context Path](https://www.baeldung.com/spring-boot-context-path)
- [sample: habr-oas-3.0](https://github.com/Mir-Platform/habr-oas-3.0/blob/master/src/main/resources/habr-1.yaml)
- [Documenting a Spring REST API Using OpenAPI 3.0](https://www.baeldung.com/spring-rest-openapi-documentation)
- [Spring Boot DataJpaTest модульный тест](https://coderoad.ru/53002232/Spring-Boot-DataJpaTest-%D0%BC%D0%BE%D0%B4%D1%83%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%82%D0%B5%D1%81%D1%82-%D0%B2%D0%BE%D0%B7%D0%B2%D1%80%D0%B0%D1%89%D0%B0%D0%B5%D1%82%D1%81%D1%8F-%D0%BA-H2-%D0%B2%D0%BC%D0%B5%D1%81%D1%82%D0%BE-mySql)
- [need test!!! sessionStorage сохраняет данные входа](https://blog.csdn.net/maidu_xbd/article/details/104774454)


- - [Все еще работаете с access token на клиенте? Тогда мы идем к вам](https://habr.com/ru/post/710552/) refresh token в cookie HttpOnly=true;Secure=true;SameSite=Strict;Path=/api/auth/ только с по аддресу продление токенов
- - [ENSURING REST API COMPATIBILITY WITH SPRING CLOUD CONTRACT](https://rpestano.wordpress.com/2021/12/28/ensuring-rest-api-compatibility-with-spring-cloud-contract/)
---
### URL`s 
- http://localhost:8080/api/persons
- http://localhost:8080/api/greeting
- http://localhost:8080/openAPI/swagger-ui.html
- http://localhost:8080/openAPI/v2/api-docs
- http://localhost:8080/openAPI/actuator
- http://localhost:8080/openAPI/h2-console/
### credentials
"forTest", "testpass"
### todo
 - refresh JWT token or not :)
 - JWT token in cookies ?
 - @see `sample: habr-oas-3.0`