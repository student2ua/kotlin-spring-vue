# Контракт API журналу оцінок (frontend3)

Документ описує, що новий фронтенд очікує від REST-сервера. Усі старі
endpoints залишаються без змін; на production додається лише отримання
таблиці, а збереження клітинки використовує наявний endpoint.

## 1. Авторизація

`POST {base}/auth/signin`

```json
{ "email": "teacher", "password": "secret" }
```

Production-відповідь:

```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "username": "teacher",
  "authorities": []
}
```

Особливості production:

- невірний логін або пароль → **400** (не 401), інші помилки → 500;
- `authorities` у `/signin` порожній; ролі є лише в claim `roles` токена
  `/signinfull`, клієнт їх не використовує;
- ендпоінта `/refresh` немає, продовження сесії — повторний вхід;
- `DELETE /auth/signin` приймає Bearer і лише логує вихід (blacklist — TODO).

SPA зберігає `accessToken` у `sessionStorage` (`f3-token`) і надсилає
`Authorization: Bearer <jwt>`. Ідентифікатор викладача сервер бере з JWT;
клієнт його не передає. На `400`/`401` під час входу показується
«Невірний логін або пароль», на `401` під час роботи — редірект на `/login`.

Під час виходу SPA надсилає `DELETE /auth/signin` best-effort (не чекає
відповіді): локальна сесія чиститься одразу, помилка запиту ігнорується.
Сервер поки лише пише в лог `LogOut user=<sub>`; реальної інвалідації JWT
немає, тому токен формально живе до `exp`.

## 2. Довідники (без змін)

Усі три відповіді — масив пар. Допускаються обидві форми серіалізації:

```json
[[1, "Бухгалтерський облік"], [2, "Зельеварение"]]
```

або

```json
[{ "first": 1, "second": "Бухгалтерський облік" }]
```

```http
GET {base}/mark/rest/v199/subjects
GET {base}/mark/rest/v199/subjects/{subjectId}/lessontypes
GET {base}/mark/rest/v199/subjects/{subjectId}/lessontypes/{lessonTypeId}/psgs
```

## 3. Таблиця (новий endpoint)

```http
GET {base}/mark/rest/v199/subjects/{subjectId}/lessontypes/{lessonTypeId}/psgs/{groupId}/gradebook
```

`{base}` — `/openAPI/api` у production, `/api` у dev (Vite proxy).

```json
{
  "meta": {
    "subject": { "id": 1, "name": "Бухгалтерський облік" },
    "lessonType": { "id": 3, "name": "Практичні" },
    "group": { "id": 10, "name": "ГР-21" },
    "semester": { "year": "2026/2027", "term": 1 }
  },
  "lessons": [
    {
      "id": "1617276",
      "label": "05.09 п.№ 2",
      "date": "2026-09-05",
      "pair": 2,
      "absentField": "1617276/21",
      "absentValue": "H  H",
      "grades": [
        { "field": "1617276/242", "label": "АктРобПар", "max": null }
      ]
    },
    {
      "id": "1629428",
      "label": "25.10 п.№ 3",
      "date": "2026-10-25",
      "pair": 3,
      "absentField": "1629428/21",
      "absentValue": "H  H",
      "grades": [
        { "field": "1629428/204", "label": "Колокв", "max": 20 },
        { "field": "1629428/242", "label": "АктРобПар", "max": null }
      ]
    }
  ],
  "students": [
    {
      "id": 374328,
      "fullName": "Драко Люциус Малфой",
      "values": {
        "1617276/21": true,
        "1617276/242": 10,
        "1629428/204": 6.8
      }
    }
  ]
}
```

Правила:

| Поле | Опис |
| --- | --- |
| `meta` | Лише для відображення (хлібні крихти, підпис таблиці). Семестр визначає сервер. |
| `lessons[].label` | Готовий підпис верхнього рівня заголовка, напр. `05.09 п.№ 2`. |
| `lessons[].id` | `scheduleElementId` заняття (використовується лише як ключ UI). |
| `lessons[].absentField` | Поле пропуску для цього заняття; значення boolean. `null`, якщо заняття без відвідуваності. |
| `lessons[].absentValue` | Канонічний рядок, який треба надіслати, коли позначено пропуск (`"H  H"`). Сервер сам визначає його з `getViewAttendance`. |
| `lessons[].grades` | 0..N оцінок на одне заняття. `max` — максимум колонки; `null` → UI бере 99. |
| `students[].values` | Плоскі значення: оцінки — числа (можуть бути дробовими, напр. `6.8`), пропуски — `true`. Відсутній ключ = порожньо / не пропущено. |
| `students[].id` | Ідентифікатор студента в межах запиту; повертається під час збереження. |
| порядок | `lessons` визначає порядок колонок зліва направо; `students` — порядок рядків. |

`field` кожної оцінки та `absentField` — це legacy-код
`scheduleElementId/typeOfControlId` (напр. `1617276/242`). Саме такі ключі
лежать у `col` Handsontable JSON, тому старий endpoint збереження працює без
змін. Синтетичні `g_*`/`a_*` більше не використовуються.

Суму балів і пропуски клієнт рахує сам, окремих полів не потрібно:

- сума всіх оцінок рядка ≤ 100;
- оцінка — дробове число `0 < mark ≤ max` (порожньо = видалити);
- пропуски показуються в годинах: кількість відмічених пар × 2.

Хвостові колонки production-таблиці (`sas49`, `count50`, `sum51`) у новий
контракт не входять: вони не мають legacy-коду для збереження, а суми й
пропуски UI обчислює самостійно.

## 4. Збереження клітинки (endpoint без змін)

```http
POST {base}/mark/rest/v199/subjects/{subjectId}/lessontypes/{lessonTypeId}/psgs/{groupId}/handsontable
```

```json
{
  "row": 374328,
  "prop": "1617276/242",
  "oldValue": "10",
  "newValue": "12"
}
```

| Поле | Значення |
| --- | --- |
| `row` | `students[].id` |
| `prop` | `grades[].field` або `absentField` |
| `newValue` | оцінка — `"12"` або `"6.8"` (кому сервер теж приймає); пропуск — `absentValue` (`"H  H"`); очищення — `""` |
| `oldValue` | поточне значення для логів; сервер його не використовує |

Семантика production-сервера:

- `""` — видаляє рядок TCM (порожня клітинка);
- `"H  H"` (будь-яке значення з `H`) — MARK = 3, пропуск;
- `0` — теж видаляє рядок, тому UI не надсилає `0`;
- число `> 99` → 400, `> max` контролює клієнт;
- відповіді: update/delete → `204`, insert → `201`, порожній пропуск без
  рядка → `200`, некоректне значення → `400`.

UI вважає успіхом будь-який `2xx`; у разі помилки клітинка відкочується й
показується повідомлення.

## 5. Що змінити на production-сервері

1. Додати `GET .../gradebook` зі структурою вище. Еталонна реалізація —
   `backend/.../repo/HandsontableGradebookConverter.kt` (демо-бекенд будує
   відповідь із реального `handsontable.json`). Для ECWO (Java 1.6) готова
   `MarkJsonUtil.toGradebookJson(vectors, ...)` — див. `doc/prod/MarkJsonUtil.java`.
2. `POST .../handsontable` **не змінюється**: `prop` уже дорівнює legacy-коду
   `seId/tocId`, а `""`/`"H  H"` сервер розуміє.
3. Решта endpoints (`subjects`, `lessontypes`, `psgs`, `auth`) не змінюються.
