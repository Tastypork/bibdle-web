import { expect, test } from "@playwright/test";
import { dismissHelp, expectInView, expectPageDoesNotScroll, shot } from "./helpers";

test("the rules the games follow are on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await dismissHelp(page);
  await expect(page.getByTestId("card-scripture-or-shakespeare")).toContainText("Scripture or Shakespeare");
  await expect(page.getByText("S or S")).toHaveCount(0);
  await expect(page.getByText("S/S")).toHaveCount(0);
  await expectPageDoesNotScroll(page);
  await shot(page, "practice-home-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await expectPageDoesNotScroll(page);
  for (const id of ["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"]) await expectInView(page, `card-${id}`);
  await shot(page, "practice-home-phone");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Passages are set in a reading serif, apart from the rest of the app.
  await page.goto("/play/quote");
  await expect(page.getByTestId("game-quote")).toBeVisible();
  const passageFont = await page.getByTestId("passage").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(passageFont.toLowerCase()).toContain("serif");
  expect(passageFont.toLowerCase()).not.toContain("fredoka");
  await shot(page, "quote-passage");

  await page.goto("/play/emoji");
  await expect(page.getByTestId("emoji-row")).toContainText("?");
  await expect(page.getByText("Each wrong guess reveals another emoji.")).toBeVisible();
  await shot(page, "emoji-board");

  await page.goto("/play/classic");
  await expect(page.getByTestId("classic-prompt")).toHaveText("Name the character");
  await page.getByTestId("guess-input").fill("g");
  await expect(page.getByRole("option", { name: "Gildor Moss" })).toBeVisible();
  await expect(page.getByRole("option", { name: "Glenna Brook" })).toBeVisible();
  await expect(page.getByRole("option", { name: /Quill/ })).toHaveCount(0);
  await shot(page, "prefix-g");

  await page.getByTestId("guess-input").fill("joseph");
  await expect(page.getByRole("option", { name: "Joseph", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "Joseph the Carpenter" })).toBeVisible();
  await expect(page.getByRole("option", { name: "Joseph of Arimathea" })).toBeVisible();
  await expect(page.getByRole("option", { name: /Nazareth|Zaph|\(/ })).toHaveCount(0);
  await shot(page, "joseph-names");

  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  const row = page.getByTestId("guess-row").first();
  for (const label of ["Testament", "Book", "Role", "People", "Era", "Gender"]) {
    await expect(row.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByTestId("letter-mask")).toHaveCount(0);
  await page.getByTestId("guess-input").fill("Dolor Vale");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByTestId("letter-mask")).toBeVisible();
  await expect(page.getByTestId("letter-mask")).toHaveAttribute("aria-label", "Starts with I");
  await expect(page.getByTestId("letter-mask")).not.toContainText("Ipsum Wren");
  await shot(page, "classic-categories");

  // Help opens on the page for this game and scrolls on its own.
  await page.getByRole("button", { name: "Help" }).click();
  const help = page.getByTestId("guide-sheet");
  await expect(help.getByRole("tab", { name: "Classic" })).toHaveAttribute("aria-selected", "true");
  const eras = help.getByTestId("eras-heading");
  await eras.scrollIntoViewIfNeeded();
  await expect(eras).toBeVisible();
  await expect(help.getByText("Creation and early world", { exact: true })).toBeVisible();
  const early = help.getByText("Early church", { exact: true });
  await early.scrollIntoViewIfNeeded();
  await expect(early).toBeVisible();
  await expect(help.getByText(/1 Corinthians/)).toBeVisible();
  await expectPageDoesNotScroll(page);
  await shot(page, "classic-help-eras");
  await page.getByRole("button", { name: "Close help" }).click();

  // The satchel lists every name and jumps by letter.
  await page.getByRole("button", { name: "Open the satchel" }).click();
  const satchel = page.getByRole("dialog", { name: "Names" });
  await satchel.getByRole("group", { name: "Jump to a letter" }).getByRole("button", { name: "G", exact: true }).click();
  await expect(satchel.getByRole("button", { name: "Gildor Moss" })).toBeInViewport();
  await satchel.getByRole("button", { name: "New Testament" }).click();
  await expect(satchel.getByRole("button", { name: "Joseph the Carpenter" })).toBeVisible();
  await expect(satchel.getByRole("button", { name: "Gildor Moss" })).toHaveCount(0);
  await expectPageDoesNotScroll(page);
  await satchel.getByRole("button", { name: "Close" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await expectPageDoesNotScroll(page);
  await expectInView(page, "guess-input");
  await shot(page, "classic-phone");

  // A phone on its side.
  await page.setViewportSize({ width: 640, height: 360 });
  await expectPageDoesNotScroll(page);
  await expectInView(page, "guess-input");
  await expectInView(page, "guess-submit");
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByTestId("guide-sheet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Close help" })).toBeInViewport();
  await shot(page, "short-landscape-help");
  await page.getByRole("button", { name: "Close help" }).click();
  await page.getByRole("button", { name: "Open the satchel" }).click();
  await expect(page.getByRole("dialog", { name: "Names" }).getByLabel("Search names")).toBeInViewport();
  await shot(page, "short-landscape-satchel");
});

test("the leaderboard says so when it is empty or fails", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/leaderboard?activity=1&mock_board=empty");
  await dismissHelp(page);
  await expect(page.getByTestId("leaderboard")).toContainText("No one has finished a game yet");
  await expect(page.getByTestId("board-row")).toHaveCount(0);

  await page.goto("/leaderboard?activity=1&mock_board=error");
  await dismissHelp(page);
  await expect(page.getByTestId("leaderboard").getByRole("button", { name: "Try again" })).toBeVisible();
});

test("the player's own row is marked and stays in reach", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/?activity=1");
  await dismissHelp(page);
  await page.getByTestId("card-classic").click();
  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await page.getByRole("button", { name: "See your result" }).click();
  await page.getByTestId("back").click();
  await page.getByTestId("tab-leaderboard").click();
  const mine = page.locator('[aria-current="true"]').first();
  await expect(mine).toContainText("You");
  await expect(mine).toContainText("1 of 5 done");
  await expect(mine).toBeInViewport();
  await expectPageDoesNotScroll(page);
});
