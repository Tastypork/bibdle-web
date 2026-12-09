import { expect, test, type Page } from "@playwright/test";
import { settle } from "./helpers";

const SIZES = [
  { width: 960, height: 540 },
  { width: 1152, height: 648 },
  { width: 1280, height: 720 },
  { width: 1600, height: 900 },
  { width: 1440, height: 810 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
];

async function winPracticeClassic(page: Page) {
  await page.goto("/play/classic");
  const close = page.getByRole("button", { name: "Close help" });
  await close.waitFor({ state: "visible", timeout: 8000 }).catch(() => undefined);
  if (await close.isVisible()) await close.click();
  await page.getByTestId("guess-input").fill("Ipsum Wren");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("button", { name: "See your result" })).toBeVisible();
  await expect(page.locator(".reveal-window .reveal-portrait")).toBeVisible();
  await expect(page.locator(".reveal-window .reveal-guide")).toHaveCount(0);
}

async function expectButtonInView(page: Page, width: number, height: number) {
  const button = page.getByRole("button", { name: "See your result" });
  await expect(button).toBeVisible();
  // Crossing from the desktop dialog to the phone sheet plays the sheet's entrance again.
  await settle(page);
  const box = await button.boundingBox();
  expect(box, `${width}x${height}`).not.toBeNull();
  expect(box!.y, `${width}x${height} top`).toBeGreaterThanOrEqual(-1);
  expect(box!.x, `${width}x${height} left`).toBeGreaterThanOrEqual(-1);
  expect(box!.y + box!.height, `${width}x${height} bottom`).toBeLessThanOrEqual(height + 1);
  expect(box!.x + box!.width, `${width}x${height} right`).toBeLessThanOrEqual(width + 1);
  await button.click({ trial: true });
}

test("See your result stays inside short viewports", async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  await winPracticeClassic(page);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expectButtonInView(page, size.width, size.height);
  }
});
