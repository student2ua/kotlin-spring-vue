import { expect, test } from "@playwright/test";

import { mockApi } from "./mocks/api.js";

test("неавторизований користувач потрапляє на сторінку входу", async ({
  page,
}) => {
  await mockApi(page);

  await page.goto("/");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByTestId("login-submit")).toBeVisible();
});

test("невірний пароль показує помилку", async ({ page }) => {
  await mockApi(page);

  await page.goto("/login");
  await page.getByTestId("login-username").locator("input").fill("teacher");
  await page.getByTestId("login-password").locator("input").fill("wrong");
  await page.getByTestId("login-submit").click();

  await expect(page.getByTestId("login-error")).toContainText(
    "Невірний логін або пароль"
  );
  await expect(page).toHaveURL(/\/login/);
});

test("кнопка входу заблокована без пароля", async ({ page }) => {
  await mockApi(page);

  await page.goto("/login");
  await page.getByTestId("login-username").locator("input").fill("teacher");

  await expect(page.getByTestId("login-submit")).toBeDisabled();

  await page.getByTestId("login-password").locator("input").fill("secret");
  await expect(page.getByTestId("login-submit")).toBeEnabled();
});

test("кнопка з очима перемикає видимість пароля", async ({ page }) => {
  await mockApi(page);

  await page.goto("/login");
  const password = page.getByTestId("login-password").locator("input");
  const toggle = page.getByTestId("login-password-toggle");

  await password.fill("secret");
  await expect(password).toHaveAttribute("type", "password");

  await toggle.click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("secret");

  await toggle.click();
  await expect(password).toHaveAttribute("type", "password");
});

test("помилка входу зникає після редагування пароля", async ({ page }) => {
  await mockApi(page);

  await page.goto("/login");
  await page.getByTestId("login-username").locator("input").fill("teacher");
  await page.getByTestId("login-password").locator("input").fill("wrong");
  await page.getByTestId("login-submit").click();

  await expect(page.getByTestId("login-error")).toBeVisible();

  await page.getByTestId("login-password").locator("input").fill("wrong2");
  await expect(page.getByTestId("login-error")).toBeHidden();
});

test("успішний вхід відкриває головну сторінку", async ({ page }) => {
  await mockApi(page);

  await page.goto("/login");
  await page.getByTestId("login-username").locator("input").fill("teacher");
  await page.getByTestId("login-password").locator("input").fill("secret");
  await page.getByTestId("login-submit").click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("home-grades-card")).toBeVisible();

  const token = await page.evaluate(() => sessionStorage.getItem("f3-token"));
  expect(token).toBe("test-token");
});
