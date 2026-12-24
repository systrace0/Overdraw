import { expect, test, type Page } from "@playwright/test";

async function openGame(page: Page) {
  await page.goto("/?seed=scene");
  // Without the interface, a screenshot shows only the scene.
  await page.addStyleTag({ content: ".screen { opacity: 0; }" });
  await expect(page.locator("canvas")).toBeVisible();
}

/** Waits until the scene has loaded and stopped moving. */
async function takeStillPicture(page: Page): Promise<string> {
  let last = "";
  await expect(async () => {
    const before = last;
    last = (await page.screenshot()).toString("base64");
    // An empty canvas compresses to almost nothing.
    expect(last.length).toBeGreaterThan(50_000);
    expect(last === before).toBe(true);
  }).toPass({ intervals: [300] });
  return last;
}

test("the camera follows the pointer, but not with reduced motion", async ({ page }) => {
  await page.mouse.move(640, 360);
  await openGame(page);
  const start = await takeStillPicture(page);
  await page.mouse.move(1200, 360);
  expect((await takeStillPicture(page)) === start).toBe(true);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.mouse.move(1210, 300);
  await expect.poll(async () => (await page.screenshot()).toString("base64") === start).toBe(false);

  // Held cards float, but not with reduced motion.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Deal" }).click();
  await takeStillPicture(page);
});
