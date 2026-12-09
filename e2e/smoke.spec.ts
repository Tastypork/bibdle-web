import { expect, test } from "@playwright/test";
import { dismissHelp, guess } from "./helpers";

const GAMES = ["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"] as const;

test("practice smoke against the mock", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const help = page.getByRole("dialog", { name: "How to play" });
  await expect(help).toBeVisible();
  await expect(page.getByRole("tab", { name: "Boxes & streaks" })).toHaveCount(0);
  await expect(help.getByText(/Practice as much as you like\./)).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();

  await expect(page.getByTestId("home")).toBeVisible();
  for (const id of GAMES) await expect(page.getByTestId(`card-${id}`)).toBeVisible();
  // Practice has no leaderboard, no streak and no countdown.
  await expect(page.getByTestId("tab-leaderboard").or(page.getByTestId("nav-leaderboard"))).toHaveCount(0);
  await expect(page.getByTestId("home-streak")).toHaveCount(0);
  await expect(page.getByTestId("tally")).toHaveText("0 played, 0 solved");

  await page.getByTestId("card-classic").click();
  await expect(page.getByTestId("game-classic")).toBeVisible();
  await page.getByRole("button", { name: "Open the satchel" }).click();
  await page.getByLabel("Search names").fill("quill");
  await expect(page.getByRole("button", { name: "Quilliam Mill" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quillias Ink" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quilliam Parchment" })).toBeVisible();
  await expect(page.getByRole("button", { name: /son of the mill/ })).toHaveCount(0);
  await page.getByRole("dialog", { name: "Names" }).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog", { name: "Names" })).toHaveCount(0);

  await page.getByTestId("guess-input").fill("Lorem");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("option", { name: /Lorem Hart/ }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  const first = page.getByTestId("guess-row").first();
  await expect(first).toHaveAttribute("data-open", "true");
  await expect(first.getByTestId("tiles").getByRole("img")).toHaveCount(6);
  await expect(first.getByRole("img", { name: /^People\. Partial\./ })).toBeVisible();
  await expect(first.getByRole("img", { name: /^Testament\. Miss\./ })).toBeVisible();

  await page.getByRole("button", { name: "Open the satchel" }).click();
  await page.getByLabel("Search names").fill("Dolor Vale");
  await page.getByRole("button", { name: /^Dolor Vale$/ }).click();
  await expect(page.getByRole("dialog", { name: "Names" })).toHaveCount(0);
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByTestId("guess-row")).toHaveCount(2);
  // The newest guess is on top and open. The older one folds to its six colors.
  await expect(page.getByTestId("guess-row").first()).toContainText("Dolor Vale");
  await expect(page.getByTestId("guess-row").first()).toHaveAttribute("data-open", "true");
  await expect(page.getByTestId("guess-row").nth(1)).toHaveAttribute("data-open", "false");

  await guess(page, "Sit Amet");
  await expect(page.getByRole("alert")).toHaveCount(0);

  await page.getByTestId("guess-input").fill("Ipsum Wren");
  await page.getByTestId("guess-submit").click();
  const reveal = page.getByTestId("reveal");
  await expect(reveal.getByRole("heading", { name: "Ipsum Wren" })).toBeVisible();
  await page.getByRole("button", { name: "See your result" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
  await expect(page.getByRole("img", { name: "Classic: solved in 4 of 6" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save image" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Copy text" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share to channel" })).toHaveCount(0);

  // The guesses stay readable after the game.
  await page.getByRole("button", { name: "Your guesses" }).click();
  await expect(page.getByTestId("lookback").getByTestId("guess-row")).toHaveCount(4);
  await page.getByTestId("back").click();
  await expect(page.getByTestId("tally")).toHaveText("1 played, 1 solved");
});

test("activity smoke against the mock", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?activity=1");
  await expect(page.getByRole("dialog", { name: "How to play" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Boxes & streaks" })).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();

  await expect(page.getByTestId("home-line")).toContainText("Five puzzles today. Play them all for your best score.");
  await expect(page.getByTestId("home-streak")).toContainText("4");
  await expect(page.getByTestId("home-countdown")).toBeVisible();
  for (const id of GAMES) await expect(page.getByTestId(`card-${id}`)).toHaveAttribute("data-status", "not_started");

  await page.getByTestId("card-quote").click();
  await expect(page.getByTestId("game-quote")).toBeVisible();
  await expect(page.getByTestId("passage")).toContainText("Lorem ipsum dolor sit amet");
  await guess(page, "Lorem Hart");
  await page.getByTestId("back").click();
  await expect(page.getByTestId("card-quote")).toHaveAttribute("data-status", "in_progress");
  await expect(page.getByTestId("card-quote")).toContainText("Resume");

  // The leaderboard: today's rows, then a longer period.
  await page.getByTestId("tab-leaderboard").click();
  await expect(page.getByTestId("leaderboard")).toBeVisible();
  await expect(page.getByTestId("board-row").first()).toContainText("Mara Quill");
  await expect(page.getByTestId("board-row").first()).toContainText("All five done");
  await page.getByRole("button", { name: "Week" }).click();
  await expect(page.getByTestId("board-row").first()).toContainText(/of 7 days/);

  // The guide is a tab of its own and scrolls like any page in a phone app.
  await page.getByTestId("tab-guide").click();
  await expect(page.getByTestId("guide")).toBeVisible();
  await page.getByRole("tab", { name: "Classic" }).click();
  await expect(page.getByRole("heading", { name: "Classic", exact: true })).toBeVisible();

  await page.getByTestId("tab-today").click();
  await expect(page.getByTestId("home")).toBeVisible();
});

test("a full day ends with the day card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?activity=1");
  await dismissHelp(page);

  const finish = async () => {
    await page.getByRole("button", { name: "See your result" }).click();
    await expect(page.getByTestId("result")).toBeVisible();
  };

  await page.getByTestId("card-classic").click();
  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await finish();
  await expect(page.getByTestId("next-game")).toContainText("Next: Quote");
  await page.getByTestId("next-game").click();

  await expect(page.getByTestId("game-quote")).toBeVisible();
  await page.getByTestId("guess-input").fill("Sit Amet");
  await page.getByTestId("guess-submit").click();
  await finish();
  await page.getByTestId("next-game").click();

  await expect(page.getByTestId("game-emoji")).toBeVisible();
  await page.getByTestId("guess-input").fill("Dolor Vale");
  await page.getByTestId("guess-submit").click();
  await finish();
  await page.getByTestId("next-game").click();

  await expect(page.getByTestId("game-verse")).toBeVisible();
  await page.getByTestId("guess-input").fill("Psalms");
  await page.getByTestId("guess-submit").click();
  await finish();
  await page.getByTestId("next-game").click();

  await expect(page.getByTestId("game-scripture-or-shakespeare")).toBeVisible();
  for (const pick of ["Scripture", "Shakespeare", "Scripture"]) {
    await page.getByRole("button", { name: pick, exact: true }).click();
  }
  await expect(page.getByTestId("reveal").getByRole("heading", { name: "3 of 3 right" })).toBeVisible();
  await finish();
  await expect(page.getByTestId("next-game")).toHaveCount(0);
  await expect(page.getByTestId("result")).toContainText("Row complete.");

  await page.getByTestId("back").click();
  await expect(page.getByTestId("home-line")).toContainText("All five done.");
  await expect(page.getByTestId("home-streak")).toContainText("5");
  for (const id of GAMES) await expect(page.getByTestId(`card-${id}`)).toHaveAttribute("data-status", "finished");

  await page.getByTestId("home-line").getByRole("button", { name: "Day card" }).click();
  const sheet = page.getByTestId("day-sheet");
  await expect(sheet.getByTestId("result-card").getByRole("img")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Save image" })).toBeEnabled();
});

test("Guess stays clickable after a pick on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play/classic");
  await dismissHelp(page);
  await page.getByTestId("guess-input").fill("Lorem");
  await page.getByRole("option", { name: /Lorem Hart/ }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByTestId("guess-row")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("Enter fills the hovered name, and a second Enter guesses it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play/classic");
  await dismissHelp(page);
  const input = page.getByTestId("guess-input");
  await input.fill("quill");
  await page.getByRole("option", { name: /Quilliam Mill/ }).hover();
  await input.press("Enter");
  await expect(input).toHaveValue("Quilliam Mill");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByTestId("guess-row")).toHaveCount(0);
  await input.press("Enter");
  await expect(page.getByTestId("guess-row")).toHaveCount(1);
  await expect(page.getByTestId("guess-row").first()).toContainText("Quilliam Mill");
});

test("a name that is not on the list does not use a guess", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play/classic");
  await dismissHelp(page);
  await page.getByTestId("guess-input").fill("Nobody At All");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByTestId("guess-row")).toHaveCount(0);
  // Typing again clears the message, and the box never lost focus.
  await page.getByTestId("guess-input").fill("Lorem Hart");
  await expect(page.getByTestId("guess-input")).toBeFocused();
  await page.getByTestId("guess-submit").click();
  await expect(page.getByTestId("guess-row")).toHaveCount(1);
});
