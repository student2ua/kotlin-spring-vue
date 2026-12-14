// Legacy endpoints serialize Kotlin Pair either as [id, name] or as
// { first, second }; the real backend uses the object form. Cover both shapes.
export const SUBJECTS = [
  { first: 1, second: "Бухгалтерський облік" },
  { first: 2, second: "Зельеварение" },
];

export const LESSON_TYPES = [
  [2, "Практичні"],
  [3, "Лабораторні"],
];

export const GROUPS = [
  { first: 10, second: "ГР-21" },
  { first: 11, second: "ГР-22" },
];

export const GRADEBOOK = {
  meta: {
    subject: { id: 1, name: "Бухгалтерський облік" },
    lessonType: { id: 2, name: "Практичні" },
    group: { id: 10, name: "ГР-21" },
    semester: { year: "2026/2027", term: 1 },
  },
  lessons: [
    {
      id: "1617276",
      label: "05.09 п.№ 2",
      date: "2026-09-05",
      pair: 2,
      absentField: "1617276/21",
      absentValue: "H  H",
      grades: [{ field: "1617276/242", label: "АктРобПар", max: null }],
    },
    {
      id: "1607858",
      label: "12.09 п.№ 2",
      date: "2026-09-12",
      pair: 2,
      absentField: "1607858/21",
      absentValue: "H  H",
      grades: [
        { field: "1607858/204", label: "Колокв", max: 20 },
        { field: "1607858/242", label: "АктРобПар", max: null },
      ],
    },
    {
      id: "1607859",
      label: "19.09 п.№ 2",
      date: "2026-09-19",
      pair: 2,
      absentField: "1607859/21",
      absentValue: "H  H",
      grades: [{ field: "1607859/242", label: "АктРобПар", max: null }],
    },
  ],
  students: [
    {
      id: 1,
      fullName: "Іваненко Іван Іванович",
      values: {
        "1617276/242": 10,
        "1607858/204": 5,
        "1607858/242": 15,
        "1607859/242": 12,
      },
    },
    {
      id: 2,
      fullName: "Петренко Олена Сергіївна",
      values: { "1617276/21": true, "1607858/242": 8 },
    },
    {
      id: 3,
      fullName: "Коваленко Дмитро Олегович",
      values: { "1617276/242": 20, "1607858/242": 10 },
    },
  ],
};

export async function mockApi(page, options = {}) {
  const state = {
    saves: [],
    logouts: [],
    gradebookRequests: 0,
    unauthorizedGradebook: false,
    logoutStatus: 200,
    ...options,
  };

  await page.route("**/api/auth/signin", async (route) => {
    const request = route.request();

    if (request.method() === "DELETE") {
      state.logouts.push({
        authorization: request.headers().authorization ?? "",
      });
      await route.fulfill({
        status: state.logoutStatus,
        contentType: "application/json",
        body: JSON.stringify({ message: "logged out" }),
      });
      return;
    }

    const body = request.postDataJSON();

    if (body.password === "secret") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accessToken: "test-token",
          tokenType: "Bearer",
          username: body.email,
          authorities: [{ authority: "ROLE_USER" }],
        }),
      });
      return;
    }

    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({ message: "Invalid user name or password" }),
    });
  });

  await page.route("**/api/mark/rest/v199/subjects", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(SUBJECTS),
    });
  });

  await page.route(
    "**/api/mark/rest/v199/subjects/*/lessontypes",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(LESSON_TYPES),
      });
    }
  );

  await page.route(
    "**/api/mark/rest/v199/subjects/*/lessontypes/*/psgs",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(GROUPS),
      });
    }
  );

  await page.route(
    "**/api/mark/rest/v199/subjects/*/lessontypes/*/psgs/*/gradebook",
    async (route) => {
      state.gradebookRequests += 1;

      if (state.unauthorizedGradebook) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Unauthorized" }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(GRADEBOOK),
      });
    }
  );

  await page.route(
    "**/api/mark/rest/v199/subjects/*/lessontypes/*/psgs/*/handsontable",
    async (route) => {
      state.saves.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify("ok"),
      });
    }
  );

  return state;
}

export function mainGrid(page) {
  return page.locator(".vxe-table--main-wrapper");
}

export function gridCell(page, testId) {
  return mainGrid(page).getByTestId(testId).first();
}

export async function pickOption(page, text) {
  const option = page
    .locator(".v-overlay-container .v-list-item")
    .filter({ hasText: text })
    .first();
  await option.waitFor({ state: "visible" });
  await option.click();
}

export async function login(page, { username = "teacher", password = "secret" } = {}) {
  await page.goto("/login");
  await page.getByTestId("login-username").locator("input").fill(username);
  await page.getByTestId("login-password").locator("input").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL((url) => url.pathname === "/" || url.pathname === "/openAPI/");
  // Wait until the authenticated layout is rendered before clicking the drawer.
  await page.getByTestId("home-grades-card").waitFor({ state: "visible" });
}

export async function openGradebook(page) {
  await page.getByTestId("nav-grades").click();
  try {
    await page.waitForURL((url) => url.pathname.endsWith("/grades"), {
      timeout: 5000,
    });
  } catch {
    // Vite may reload the page right after login (dependency optimization),
    // which drops the click. Retry once before failing the test.
    await page.getByTestId("nav-grades").click();
    await page.waitForURL((url) => url.pathname.endsWith("/grades"));
  }

  await page.getByTestId("subject-select").click();
  await pickOption(page, "Бухгалтерський облік");

  await page.getByTestId("lessontype-select").click();
  await pickOption(page, "Практичні");

  await page.getByTestId("group-select").click();
  await pickOption(page, "ГР-21");

  await gridCell(page, "grade-1-1617276/242").waitFor({ state: "visible" });
}
