# frontend3

Новий SPA-клієнт порталу «Mark» (Vue 3 + Vite + Vuetify 4 + vxe-table).
Замінює застарілий `frontend/` у повній Maven-збірці; старий каталог поки
залишається в репозиторії для ручного запуску.

## Стек

- Vue 3.5, Vite 8, JavaScript (без TypeScript)
- Vuetify 4 (Drawer Layout 01, світла/темна тема)
- Vue Router 5, Pinia 4, Axios
- `vxe-table` 4 (MIT) — дворівневі заголовки, закріплені колонки, валідація
- Playwright 1.66 (Chrome, mock API)

## Вимоги

Node 26 (перевірено на v26.15.0) та npm 11. Maven-збірка сама завантажує
Node 26.15.0 через `frontend-maven-plugin`, тож глобальний Node не потрібен.

## Розробка

```bash
cd frontend3
npm install
npm run dev          # http://localhost:5173
```

Dev-сервер проксіює `/api` на Spring Boot: `http://localhost:8080/openAPI`.
Спочатку запустіть backend:

```bash
mvn --projects backend spring-boot:run
```

Демо-користувачі: `tor / optom`, `forTest / testpass`.

## Збірка

```bash
npm run lint
npm run build        # -> frontend3/target/dist (base /openAPI/)
npm run test:e2e     # Playwright, Chrome, mock API
```

Повна Maven-збірка з кореня:

```bash
mvn clean install
```

Порядок модулів у `pom.xml` важливий: `frontend3` збирається до `backend`,
інакше backend скопіює стару/порожню `target/dist`.

## Маршрути

| URL | Опис |
| --- | --- |
| `/login` | Вхід (JWT) |
| `/` | Головна (dashboard) |
| `/grades` | Журнал оцінок |

## Контракт API

Див. [docs/gradebook-api.md](docs/gradebook-api.md).

Коротко: довідники та збереження клітинки — старі endpoints v199; таблиця
завантажується з нового `GET .../psgs/{groupId}/gradebook`, де `field` оцінки
та пропуску — це legacy-код `seId/tocId` (напр. `1617276/242`), тому серверне
збереження лишається без змін.

## Особливості

- Авторизація: JWT у `sessionStorage` (`f3-token`), axios-інтерсептор,
  401 → очищення сесії та редірект на `/login`; на вході невірні дані — і
  `400` (production), і `401` (демо). Вихід — best-effort
  `DELETE /auth/signin` (сервер лише логує; локальна сесія чиститься одразу).
- Оцінка: дробове число `0 < mark ≤ max` (максимум колонки з сервера, дефолт
  99), сума балів ≤ 100; приймаються і `.`, і `,`.
- Пропуск: один checkbox на пару, зберігається канонічним `"H  H"` / `""`;
  підсумок — години (кількість відміток × 2).
- Збереження: автоматично після `Enter`/blur; кнопки «зберегти все» немає.
- Тема зберігається в `localStorage.theme`; для тестів виставляється
  `html[data-theme]`, для vxe-table — `html[data-vxe-ui-theme]`.
- Таблиця займає всю доступну висоту; колонка ПІБ закріплена ліворуч, сума
  балів і кількість пропусків — праворуч; палітра vxe-table успадковує
  кольори активної теми Vuetify.
- Тестові атрибути: `data-testid` на всіх інтерактивних елементах.


## vite Shortcuts
press r + enter to restart the server
press u + enter to show server url
press o + enter to open in browser
press c + enter to clear console
press q + enter to quit

## todo
[x] LoginView.vue глаз на пароль, дизейблить сабмит без пароля? убирать ошибку входа при изменении логина\пароля 
[x] GradebookTable.vue таблица не на всю высоту, фиксируются заголовки а не колумы, на таблицу не действует тема
[x] GradebookTable.vue 	заголовки дат 29.09 п.№ 2 центровать
[ ] GradebookTable.vue добавим в таблицу футер-строку кол-во для колумов пропусков
[ ] GradebookTable.vue добавим єкспорт CSV кнопку справа вверху над таблицей
[x] за логаутом відкравляти DELETE на REST signin (best-effort, сервер лише логує; blacklist — на проді пізніше)
[ ] /refresh на проде
[ ] проверить выгодность вместо шрифтов использовать SVG

<div class="header-logo">
      <a href="https://hneu.edu.ua" aria-label="Перейти на головну сторінку">
                        <span class="header-logo__wrapper">
                            <img src="https://hneu.edu.ua/images/logo.png" width="50" height="50" alt="ХНЕУ">
                            <span class="header-logo__title"><b>ХНЕУ</b><span>ім. Семена Кузнеця</span></span>
                        </span>
                    </a>
</div>
light-schema main color #213d7c
