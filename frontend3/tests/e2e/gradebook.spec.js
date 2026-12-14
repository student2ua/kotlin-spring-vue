import { expect, test } from "@playwright/test";

import { gridCell, login, mockApi, openGradebook } from "./mocks/api.js";

// Cell fields are the legacy "scheduleElementId/typeOfControlId" codes of the
// production server, so the unchanged save endpoint understands them.
const ACT_L1 = "grade-1-1617276/242";
const COLLOQUIUM = "grade-1-1607858/204";
const ACT_L2 = "grade-1-1607858/242";
const ACT_L3 = "grade-1-1607859/242";

test("редагування оцінки зберігається та перераховує суму", async ({
  page,
}) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const sum = gridCell(page, "sum-1");
  await expect(sum).toHaveText("42");

  const input = gridCell(page, ACT_L1);
  await input.fill("25");
  await input.press("Enter");

  await expect.poll(() => state.saves.length).toBe(1);
  expect(state.saves[0]).toEqual({
    row: 1,
    prop: "1617276/242",
    oldValue: "10",
    newValue: "25",
  });

  await expect(sum).toHaveText("57");
  await expect(page.getByTestId("snackbar")).toContainText("Збережено");
});

test("дробова оцінка приймається і зберігається через кому", async ({
  page,
}) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const input = gridCell(page, ACT_L2);
  await input.fill("6,8");
  await input.press("Enter");

  await expect.poll(() => state.saves.length).toBe(1);
  expect(state.saves[0]).toEqual({
    row: 1,
    prop: "1607858/242",
    oldValue: "15",
    newValue: "6.8",
  });

  await expect(input).toHaveValue("6.8");
  await expect(gridCell(page, "sum-1")).toHaveText("33.8");
});

test("позначка пропуску зберігається канонічним значенням", async ({
  page,
}) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  await gridCell(page, "absence-1-1607859").check();

  await expect.poll(() => state.saves.length).toBe(1);
  expect(state.saves[0]).toEqual({
    row: 1,
    prop: "1607859/21",
    oldValue: "",
    newValue: "H  H",
  });

  // One missed pair is counted as two academic hours.
  await expect(gridCell(page, "absences-1")).toHaveText("2");
});

test("зняття позначки пропуску очищає значення", async ({ page }) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const checkbox = gridCell(page, "absence-2-1617276");
  await expect(checkbox).toBeChecked();
  await checkbox.uncheck();

  await expect.poll(() => state.saves.length).toBe(1);
  expect(state.saves[0]).toEqual({
    row: 2,
    prop: "1617276/21",
    oldValue: "H  H",
    newValue: "",
  });
  await expect(gridCell(page, "absences-2")).toHaveText("0");
});

test("оцінка понад максимум не зберігається", async ({ page }) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const input = gridCell(page, COLLOQUIUM);
  await input.fill("25");
  await input.press("Enter");

  await expect(page.getByTestId("snackbar")).toContainText(
    "Оцінка не може перевищувати 20"
  );
  await expect(input).toHaveValue("5");
  expect(state.saves).toHaveLength(0);
});

test("нечислове значення не зберігається", async ({ page }) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const input = gridCell(page, ACT_L1);
  await input.fill("abc");
  await input.press("Enter");

  await expect(page.getByTestId("snackbar")).toContainText(
    "Оцінка має бути числом"
  );
  await expect(input).toHaveValue("10");
  expect(state.saves).toHaveLength(0);
});

test("сума балів не може перевищувати 100", async ({ page }) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const input = gridCell(page, ACT_L1);
  await input.fill("80");
  await input.press("Enter");

  await expect(page.getByTestId("snackbar")).toContainText(
    "Сума балів не може перевищувати 100"
  );
  await expect(input).toHaveValue("10");
  expect(state.saves).toHaveLength(0);
});

test("порожнє значення очищає оцінку", async ({ page }) => {
  const state = await mockApi(page);

  await login(page);
  await openGradebook(page);

  const input = gridCell(page, ACT_L3);
  await input.fill("");
  await input.press("Enter");

  await expect.poll(() => state.saves.length).toBe(1);
  expect(state.saves[0]).toMatchObject({
    row: 1,
    prop: "1607859/242",
    oldValue: "12",
    newValue: "",
  });
  await expect(gridCell(page, "sum-1")).toHaveText("30");
});

test("таблиця заповнює висоту, ПІБ закріплено, тема застосовується", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 760 });
  await mockApi(page);

  await login(page);
  await openGradebook(page);

  const hostBox = await page.locator(".gradebook-host").boundingBox();
  const tableBox = await page.locator(".gradebook-table").boundingBox();
  expect(tableBox.height).toBeGreaterThan(400);
  expect(tableBox.height).toBeGreaterThanOrEqual(hostBox.height - 2);

  const fixedName = page
    .locator(".vxe-table--fixed-left-wrapper")
    .getByText("Іваненко Іван Іванович");
  await expect(fixedName).toBeVisible();
  const fixedBefore = await fixedName.boundingBox();

  const bodyWrapper = page.locator(
    ".vxe-table--main-wrapper .vxe-table--body-wrapper"
  );

  const geometry = () =>
    page.evaluate((testId) => {
      const rect = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
      const input = document.querySelector(`[data-testid="${testId}"]`);
      const header = [
        ...document.querySelectorAll(
          ".vxe-table--main-wrapper .vxe-header--column"
        ),
      ].find((el) => el.textContent.trim() === "АктРобПар");
      const handle = document.querySelector(".vxe-table--scroll-x-handle");
      return {
        cellLeft: rect(input?.closest(".vxe-body--column"))?.left,
        headerLeft: rect(header)?.left,
        nameLeft: rect(
          document.querySelector(
            ".vxe-table--fixed-left-wrapper .vxe-body--row .vxe-body--column"
          )
        )?.left,
        scrollbarHeight: handle?.offsetHeight ?? 0,
        scrollWidth: handle?.scrollWidth ?? 0,
        clientWidth: handle?.clientWidth ?? 0,
        scrollLeft: handle?.scrollLeft ?? 0,
      };
    }, ACT_L1);

  const before = await geometry();
  // A visible, scrollable horizontal scrollbar is required to reach the
  // remaining lessons without a trackpad.
  expect(before.scrollbarHeight).toBeGreaterThan(0);
  const scrollable = before.scrollWidth - before.clientWidth;
  expect(scrollable).toBeGreaterThan(0);

  const scrollBy = Math.min(300, scrollable);
  await page.locator(".vxe-table--scroll-x-handle").evaluate((el, by) => {
    el.scrollLeft = by;
  }, scrollBy);
  await page.waitForTimeout(300);

  const after = await geometry();
  // Header and body scroll together by exactly the scrolled distance; the
  // name column stays pinned.
  expect(after.scrollLeft).toBeGreaterThan(0);
  expect(before.cellLeft - after.cellLeft).toBeGreaterThan(scrollBy - 5);
  expect(Math.abs(before.cellLeft - after.cellLeft - scrollBy)).toBeLessThan(5);
  expect(Math.abs(after.cellLeft - after.headerLeft)).toBeLessThan(2);
  expect(Math.abs(after.nameLeft - before.nameLeft)).toBeLessThan(2);

  const fixedAfter = await fixedName.boundingBox();
  expect(Math.abs(fixedAfter.x - fixedBefore.x)).toBeLessThan(2);

  await page.getByTestId("theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-vxe-ui-theme",
    "dark"
  );
  const bodyBackground = await bodyWrapper.evaluate(
    (el) => getComputedStyle(el).backgroundColor
  );
  expect(bodyBackground).toBe("rgb(30, 30, 30)");
});
