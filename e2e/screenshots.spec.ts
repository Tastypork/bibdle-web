import { expect, test } from "@playwright/test";

const dir = "/opt/cursor/artifacts/screenshots";

async function shot(page: import("@playwright/test").Page, name: string) {
  await page.screenshot({ path: `${dir}/${name}.png` });
}

async function dismissHelp(page: import("@playwright/test").Page) {
  const close = page.getByRole("button", { name: "Close help" });
  try {
    await close.waitFor({ state: "visible", timeout: 5000 });
    await close.click();
  } catch {
    // Help stays closed after the first visit.
  }
}

test("capture hub, games, reveal, card, and practice", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await dismissHelp(page);
  await expect(page.getByTestId("hub")).toBeVisible();
  await shot(page, "practice-hub-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "practice-hub-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?activity=1");
  await dismissHelp(page);
  await expect(page.getByText("Five puzzles today. Play them all for your best score.")).toBeVisible();
  await shot(page, "activity-hub-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "activity-hub-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  for (const game of ["quote", "emoji", "verse", "scripture-or-shakespeare"] as const) {
    await page.goto(`/play/${game}`);
    await expect(page.getByTestId(`game-${game}`)).toBeVisible();
    await shot(page, `game-${game}-desktop`);
  }

  await page.goto("/play/classic");
  await expect(page.getByTestId("guess-input")).toBeVisible();
  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Partial").first()).toBeVisible();
  await shot(page, "game-classic-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "game-classic-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId("guess-input").fill("Ipsum Wren");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("button", { name: "See your result" })).toBeVisible();
  await shot(page, "reveal-desktop");
  await page.getByRole("button", { name: "See your result" }).click();
  const card = page.getByTestId("result-card");
  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await shot(page, "result-review-desktop");
  await card.getByRole("img", { name: "Classic: solved in 2 of 6" }).screenshot({ path: `${dir}/result-card.png` });
});
