import { expect, test, type Page } from "@playwright/test";
import { SHOT_DIR, dismissHelp, guess, shot } from "./helpers";

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

async function both(page: Page, name: string) {
  await page.setViewportSize(DESKTOP);
  await shot(page, `${name}-desktop`);
  await page.setViewportSize(PHONE);
  await shot(page, `${name}-phone`);
}

// Still pictures, so nothing is caught halfway through a move.
test.use({ reducedMotion: "reduce" });

test("capture home, games, reveal, card, leaderboard and guide", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await dismissHelp(page);
  await expect(page.getByTestId("home")).toBeVisible();
  await both(page, "practice-home");

  await page.goto("/?activity=1");
  await dismissHelp(page);
  await expect(page.getByTestId("home-line")).toContainText("Five puzzles today.");
  await both(page, "home");

  await page.getByTestId("tab-leaderboard").click();
  await expect(page.getByTestId("board-row").first()).toBeVisible();
  await both(page, "leaderboard");

  await page.getByTestId("tab-guide").click();
  await expect(page.getByTestId("guide")).toBeVisible();
  await both(page, "guide");

  for (const game of ["quote", "emoji", "verse", "scripture-or-shakespeare"] as const) {
    await page.goto(`/play/${game}?activity=1`);
    await dismissHelp(page);
    await expect(page.getByTestId(`game-${game}`)).toBeVisible();
    await both(page, `game-${game}`);
  }

  await page.goto("/play/classic?activity=1");
  await dismissHelp(page);
  await guess(page, "Dolor Vale");
  await guess(page, "Sit Amet");
  await guess(page, "Ipsum Wren");
  await both(page, "game-classic");

  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("button", { name: "See your result" })).toBeVisible();
  await both(page, "reveal");

  await page.getByRole("button", { name: "See your result" }).click();
  const card = page.getByTestId("result-card").getByRole("img", { name: "Classic: solved in 4 of 6" });
  await expect(card).toBeVisible();
  await both(page, "result");
  await card.screenshot({ path: `${SHOT_DIR}/result-card.png` });
});
