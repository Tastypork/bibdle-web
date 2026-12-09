import { mkdirSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

/** Where screenshots go. Set BIBDLE_SHOTS to send them somewhere else. */
export const SHOT_DIR = process.env.BIBDLE_SHOTS ?? "test-results/screens";

export async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: `${SHOT_DIR}/${name}.png` });
}

/** Help opens by itself on a first visit. Close it if it is there. */
export async function dismissHelp(page: Page): Promise<void> {
  // The app decides whether to open help once the day has loaded.
  await page.locator(".app[data-loaded]").waitFor({ timeout: 30_000 });
  const help = page.getByRole("dialog", { name: "How to play" });
  try {
    await help.waitFor({ state: "visible", timeout: 1500 });
  } catch {
    return; // Help stays closed after the first visit.
  }
  await page.getByRole("button", { name: "Close help" }).click();
  await help.waitFor({ state: "hidden" });
}

/** Waits for every move that ends by itself, so measurements are of the resting layout. */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let pass = 0; pass < 4; pass += 1) {
      const moving = document.getAnimations().filter((item) => item.effect?.getComputedTiming().iterations !== Infinity && item.playState !== "finished");
      if (moving.length === 0) return;
      await Promise.all(moving.map((item) => item.finished.catch(() => undefined)));
    }
  });
}

export async function guess(page: Page, name: string): Promise<void> {
  const before = await page.getByTestId("guess-row").count();
  await page.getByTestId("guess-input").fill(name);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByTestId("guess-row")).toHaveCount(before + 1);
  await settle(page);
}

/** The page itself never scrolls. Only lists inside it do. */
export async function expectPageDoesNotScroll(page: Page): Promise<void> {
  await settle(page);
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      scrollY: window.scrollY,
      scrollX: window.scrollX,
      rootOverflow: getComputedStyle(root).overflow,
      bodyOverflow: getComputedStyle(body).overflowY,
      rootExtra: root.scrollHeight - root.clientHeight,
      rootExtraX: root.scrollWidth - root.clientWidth,
      bodyExtra: body.scrollHeight - body.clientHeight,
    };
  });
  const note = JSON.stringify(metrics);
  expect(metrics.scrollY, note).toBe(0);
  expect(metrics.scrollX, note).toBe(0);
  expect(metrics.rootOverflow, note).toContain("hidden");
  expect(metrics.bodyOverflow, note).toContain("hidden");
  expect(metrics.rootExtra, note).toBeLessThanOrEqual(1);
  expect(metrics.rootExtraX, note).toBeLessThanOrEqual(1);
  expect(metrics.bodyExtra, note).toBeLessThanOrEqual(1);
}

/** The element sits wholly inside the window. */
export async function expectInView(page: Page, testId: string): Promise<void> {
  const size = page.viewportSize();
  if (!size) throw new Error("no viewport");
  await settle(page);
  const box = await page.getByTestId(testId).boundingBox();
  const note = `${testId} at ${size.width}x${size.height}: ${JSON.stringify(box)}`;
  expect(box, note).not.toBeNull();
  expect(box!.x, note).toBeGreaterThanOrEqual(-1);
  expect(box!.y, note).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width, note).toBeLessThanOrEqual(size.width + 1);
  expect(box!.y + box!.height, note).toBeLessThanOrEqual(size.height + 1);
}
