import { expect, test } from "@playwright/test";

import { login, mockApi, openGradebook } from "./mocks/api.js";

test("тема перемикається та зберігається після перезавантаження", async ({
  page,
}) => {
  await mockApi(page);
  await login(page);

  await page.getByTestId("theme-toggle").click();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");

  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("home-grades-card")).toBeVisible();
});

test("401 під час завантаження таблиці повертає на сторінку входу", async ({
  page,
}) => {
  await mockApi(page, { unauthorizedGradebook: true });
  await login(page);

  await page.getByTestId("nav-grades").click();
  await expect(page).toHaveURL(/\/grades/);

  await page.getByTestId("subject-select").click();
  await page
    .locator(".v-overlay-container .v-list-item")
    .filter({ hasText: "Бухгалтерський облік" })
    .first()
    .click();

  await page.getByTestId("lessontype-select").click();
  await page
    .locator(".v-overlay-container .v-list-item")
    .filter({ hasText: "Практичні" })
    .first()
    .click();

  await page.getByTestId("group-select").click();
  await page
    .locator(".v-overlay-container .v-list-item")
    .filter({ hasText: "ГР-21" })
    .first()
    .click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByTestId("login-submit")).toBeVisible();
});

test("сесія зберігається після перезавантаження", async ({ page }) => {
  await mockApi(page);
  await login(page);
  await page.reload();

  await expect(page.getByTestId("home-grades-card")).toBeVisible();
  await expect(page).not.toHaveURL(/\/login/);
});

test("вихід очищає сесію та повідомляє сервер", async ({ page }) => {
  const state = await mockApi(page);
  await login(page);
  await openGradebook(page);

  await page.getByTestId("user-menu").click();
  await page.getByTestId("logout").click();

  await expect(page).toHaveURL(/\/login/);
  expect(
    await page.evaluate(() => sessionStorage.getItem("f3-token"))
  ).toBeNull();

  await expect.poll(() => state.logouts.length).toBe(1);
  expect(state.logouts[0].authorization).toBe("Bearer test-token");
});

test("помилка запиту logout не заважає виходу", async ({ page }) => {
  const state = await mockApi(page, { logoutStatus: 401 });
  await login(page);

  await page.getByTestId("user-menu").click();
  await page.getByTestId("logout").click();

  await expect(page).toHaveURL(/\/login/);
  expect(
    await page.evaluate(() => sessionStorage.getItem("f3-token"))
  ).toBeNull();

  await expect.poll(() => state.logouts.length).toBe(1);
  // Give the rejected request a chance to trigger a retry/recursion.
  await page.waitForTimeout(300);
  expect(state.logouts).toHaveLength(1);
  await expect(page.getByTestId("login-submit")).toBeVisible();
});
