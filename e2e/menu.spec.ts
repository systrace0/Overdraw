import { expect, test } from "@playwright/test";

test("starts on the home screen, and Deal leads to the first table", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overdraw" })).toBeVisible();
  await expect(page.getByText("Tisch 1 von 3")).toBeHidden();

  await page.getByRole("button", { name: "Deal" }).click();
  await expect(page.getByText("Tisch 1 von 3")).toBeVisible();
  await expect(page.getByRole("button", { name: "Deal" })).toBeFocused();
});

test("Escape opens and closes the pause menu without changing the run", async ({ page }) => {
  await page.goto("/?seed=test-1");
  await page.getByRole("button", { name: "Deal" }).click();
  const hit = page.getByRole("button", { name: "Hit" });
  await expect(hit).toBeFocused();

  await page.keyboard.press("Escape");
  const pause = page.getByRole("dialog", { name: "Pause" });
  await expect(pause.getByRole("button", { name: "Weitermachen" })).toBeFocused();
  // The game behind the menu cannot be used.
  const lockedGame = page.locator("[inert]").filter({ has: hit });
  await expect(lockedGame).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(pause).toBeHidden();
  await expect(lockedGame).toHaveCount(0);
  await expect(hit).toBeFocused();

  await page.getByRole("button", { name: "Pause" }).click();
  await pause.getByRole("button", { name: "Weitermachen" }).click();
  await expect(pause).toBeHidden();
  await expect(hit).toBeEnabled();
});

test("leaving the game asks first and then leads to a new run", async ({ page }) => {
  await page.goto("/?seed=test-1");
  await page.getByRole("button", { name: "Deal" }).click();
  await expect(page.getByRole("button", { name: "Hit" })).toBeEnabled();

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Spiel verlassen" }).click();
  const question = page.getByRole("alertdialog", { name: "Bist du sicher?" });
  await expect(question.getByRole("button", { name: "Nein, zurück" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Pause" })).toBeVisible();

  await page.getByRole("button", { name: "Spiel verlassen" }).click();
  await question.getByRole("button", { name: "Ja, verlassen" }).click();
  await expect(page.getByRole("heading", { name: "Overdraw" })).toBeVisible();
  // There is no run to pause here.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Deal" }).click();
  await expect(page.getByRole("button", { name: "Deal" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Hit" })).toBeHidden();
});

test("a double click on Spiel verlassen does not answer the question", async ({ page }) => {
  await page.goto("/?seed=test-1");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Spiel verlassen" }).dblclick();
  await expect(page.getByRole("alertdialog", { name: "Bist du sicher?" })).toBeVisible();
});

test.describe("with animations", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  // CI draws every animated picture without a GPU, which takes long.
  test.describe.configure({ timeout: 90_000 });

  test("no cards are dealt behind the pause menu", async ({ page }) => {
    await page.goto("/?seed=test-1");
    const deal = page.getByRole("button", { name: "Deal" });
    await deal.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Pause" })).toBeVisible();
    const hit = page.getByRole("button", { name: "Hit", includeHidden: true });
    // Much longer than dealing takes.
    await page.waitForTimeout(3000);
    await expect(hit).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(hit).toBeEnabled();
    await expect(hit).toBeFocused();
  });
});
