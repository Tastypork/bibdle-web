import { expect, test } from "@playwright/test";

test("practice and activity smoke against the mock", async ({ page }) => {
  await page.goto("/");
  const help = page.getByRole("dialog", { name: "How to play" });
  await expect(help).toBeVisible();
  await expect(page.getByRole("tab", { name: "Boxes & streaks" })).toHaveCount(0);
  await expect(help.getByText("Practice as much as you like.").filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();
  await expect(page.getByTestId("hub")).toBeVisible();
  for (const id of ["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"]) {
    await expect(page.getByTestId(`station-${id}`)).toBeVisible();
  }

  await page.getByTestId("station-classic").click();
  await expect(page.getByTestId("game-classic")).toBeVisible();
  await page.getByRole("button", { name: "Open the satchel" }).click();
  await page.getByLabel("Search names").fill("quill");
  await expect(page.getByRole("button", { name: "Quilliam Mill" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quillias Ink" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quilliam Parchment" })).toBeVisible();
  await expect(page.getByRole("button", { name: /son of the mill/ })).toHaveCount(0);
  await page.getByRole("dialog", { name: "Names" }).getByRole("button", { name: "Close" }).click();

  await page.getByTestId("guess-input").fill("Lorem");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("option", { name: /Lorem Hart/ }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Partial").first()).toBeVisible();
  await expect(page.getByText("Miss").first()).toBeVisible();

  await page.getByRole("button", { name: "Open the satchel" }).click();
  await page.getByLabel("Search names").fill("Dolor Vale");
  await page.getByRole("button", { name: /^Dolor Vale$/ }).click();
  await expect(page.getByRole("dialog", { name: "Names" })).toBeHidden();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Dolor Vale")).toBeVisible();

  await page.getByTestId("guess-input").fill("Sit Amet");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Sit Amet")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  await page.getByTestId("guess-input").fill("Ipsum Wren");
  await page.getByTestId("guess-submit").click();
  await expect(page.getByRole("button", { name: "See your result" })).toBeVisible();
  await expect(page.getByText("Ipsum Wren").first()).toBeVisible();
  await page.getByRole("button", { name: "See your result" }).click();
  await expect(page.getByTestId("result-card")).toBeVisible();
  await expect(page.getByRole("img", { name: "Classic: solved in 4 of 6" })).toBeVisible();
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

test("Guess stays clickable after a pick on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play/classic");
  await page.getByRole("button", { name: "Close help" }).click();
  await page.getByTestId("guess-input").fill("Lorem");
  await page.getByRole("option", { name: /Lorem Hart/ }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByTestId("guess-submit").click();
  await expect(page.getByText("Partial").first()).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
