import { expect, test } from "@playwright/test";

test("practice and activity smoke against the mock", async ({ page }) => {
  await page.goto("/");
  const help = page.getByRole("dialog", { name: "How to play" });
  await expect(help).toBeVisible();
  await expect(page.getByRole("tab", { name: "Boxes & streaks" })).toHaveCount(0);
  await expect(help.getByText("Practice as much as you like.")).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();
  await expect(page.getByTestId("hub")).toBeVisible();
  for (const id of ["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"]) {
    await expect(page.getByTestId(`station-${id}`)).toBeVisible();
  }

  await page.getByTestId("station-classic").click();
  await expect(page.getByTestId("game-classic")).toBeVisible();
  await page.getByRole("button", { name: "Open the satchel" }).click();
  await page.getByLabel("Search names").fill("quillias");
  await expect(page.getByRole("button", { name: /son of the mill/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /ink bearer/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /letter writer/ })).toBeVisible();
  await page.getByRole("dialog", { name: "Names" }).getByRole("button", { name: "Close" }).click();

  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Partial").first()).toBeVisible();
  await expect(page.getByText("Miss").first()).toBeVisible();

  await page.getByTestId("guess-input").fill("Ipsum Wren");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("button", { name: "See your result" })).toBeVisible();
  await expect(page.getByText("Ipsum Wren").first()).toBeVisible();
  await page.getByRole("button", { name: "See your result" }).click();
  await expect(page.getByTestId("result-card")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save image" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy text" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share to channel" })).toHaveCount(0);
  await expect(page.locator(".share-text")).toContainText("Bibdle Practice Classic");

  await page.goto("/?activity=1");
  await expect(page.getByRole("dialog", { name: "How to play" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Boxes & streaks" })).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();
  await expect(page.getByText("Five puzzles today. Play them all for your best score.")).toBeVisible();
  await page.getByTestId("station-quote").click();
  await expect(page.getByTestId("game-quote")).toBeVisible();
  await expect(page.getByText(/Lorem ipsum dolor sit amet/)).toBeVisible();
});
