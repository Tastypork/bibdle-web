import { expect, test, type Page } from "@playwright/test";

const dir = "/opt/cursor/artifacts/sire-review";

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${dir}/${name}.png` });
}

async function dismissHelp(page: Page) {
  const help = page.getByRole("dialog", { name: "How to play" });
  try {
    await help.waitFor({ state: "visible", timeout: 4000 });
    await page.getByRole("button", { name: "Close help" }).click();
    await help.waitFor({ state: "hidden" });
  } catch {
    // Help stays closed after the first visit.
  }
}

async function expectPageDoesNotScroll(page: Page) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const rootStyle = getComputedStyle(root);
    const bodyStyle = getComputedStyle(body);
    return {
      scrollY: window.scrollY,
      scrollX: window.scrollX,
      rootOverflow: rootStyle.overflow,
      bodyOverflow: bodyStyle.overflowY,
      rootExtra: root.scrollHeight - root.clientHeight,
      bodyExtra: body.scrollHeight - body.clientHeight,
      innerHeight: window.innerHeight,
      vv: window.visualViewport?.height,
      css: getComputedStyle(root).getPropertyValue("--vv-height").trim(),
      bodyH: body.clientHeight,
      rootH: root.clientHeight,
    };
  });
  expect(metrics.scrollY).toBe(0);
  expect(metrics.scrollX).toBe(0);
  expect(metrics.rootOverflow).toContain("hidden");
  expect(metrics.bodyOverflow).toContain("hidden");
  expect(metrics.rootExtra, JSON.stringify(metrics)).toBeLessThanOrEqual(1);
  expect(metrics.bodyExtra).toBeLessThanOrEqual(1);
}

test("review front end fits, pages, and shows the new classic and pool rules", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await dismissHelp(page);
  await expect(page.getByTestId("station-scripture-or-shakespeare")).toContainText("Scripture or Shakespeare");
  await expect(page.getByText("S or S")).toHaveCount(0);
  await expect(page.getByText("S/S")).toHaveCount(0);
  await shot(page, "hub-scripture-or-shakespeare");
  const desktopBanner = await page.locator(".practice-banner").boundingBox();
  expect(desktopBanner).not.toBeNull();
  expect(desktopBanner!.height).toBeGreaterThan(160);
  expect(desktopBanner!.height).toBeLessThan(200);
  await shot(page, "practice-hub-desktop");
  await expectPageDoesNotScroll(page);

  await page.setViewportSize({ width: 390, height: 844 });
  const phoneBanner = await page.locator(".practice-banner").boundingBox();
  expect(phoneBanner).not.toBeNull();
  expect(phoneBanner!.height).toBeGreaterThan(150);
  expect(phoneBanner!.height).toBeLessThan(190);
  await shot(page, "practice-hub-phone");
  await expectPageDoesNotScroll(page);
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/play/quote");
  await expect(page.getByTestId("game-quote")).toBeVisible();
  const quoteFont = await page.locator("blockquote.prompt-text").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(quoteFont.toLowerCase()).toContain("literata");
  expect(quoteFont.toLowerCase()).not.toContain("fraunces");
  await shot(page, "quote-literata");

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
  for (const label of ["Testament", "Book", "Role", "People", "Era", "Gender"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByTestId("letter-mask")).toBeVisible();
  await expect(page.getByTestId("letter-mask")).toContainText("_");
  await expect(page.getByTestId("letter-mask")).not.toContainText("Ipsum Wren");
  await shot(page, "classic-categories");

  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByRole("tab", { name: "Classic" })).toHaveAttribute("aria-selected", "true");
  const eras = page.getByRole("heading", { name: "Eras" });
  for (let i = 0; i < 16 && !(await eras.isVisible()); i += 1) {
    await page.getByRole("button", { name: "Next" }).click();
  }
  await expect(eras).toBeVisible();
  await expect(page.getByRole("heading", { name: "Creation and early world" })).toBeVisible();
  await expect(page.getByText("Genesis", { exact: true }).filter({ visible: true })).toBeVisible();
  const early = page.getByRole("heading", { name: "Early church" });
  for (let i = 0; i < 12 && !(await early.isVisible()); i += 1) {
    await page.getByRole("button", { name: "Next" }).click();
  }
  await expect(early).toBeVisible();
  await expect(page.getByText(/1 Corinthians/).filter({ visible: true })).toBeVisible();
  await shot(page, "classic-help-eras");
  const helpScroll = await page.locator(".help-sheet").evaluate((el) => ({
    overflow: getComputedStyle(el).overflow,
    extra: el.scrollHeight - el.clientHeight,
  }));
  expect(helpScroll.overflow).toContain("hidden");
  expect(helpScroll.extra).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Close help" }).click();

  await page.getByRole("button", { name: "Open the satchel" }).click();
  const satchel = page.getByRole("dialog", { name: "Names" });
  await expect(satchel.getByRole("button", { name: "Next" })).toBeVisible();
  await satchel.getByRole("button", { name: "G", exact: true }).click();
  await expect(satchel.getByRole("button", { name: "Gildor Moss" })).toBeVisible();
  const satchelScroll = await satchel.evaluate((el) => ({
    overflow: getComputedStyle(el).overflow,
    extra: el.scrollHeight - el.clientHeight,
  }));
  expect(satchelScroll.overflow).toContain("hidden");
  expect(satchelScroll.extra).toBeLessThanOrEqual(1);
  await satchel.getByRole("button", { name: "Close" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await expectPageDoesNotScroll(page);
  const guess = await page.getByTestId("guess-input").boundingBox();
  expect(guess).not.toBeNull();
  expect(guess!.y + guess!.height).toBeLessThanOrEqual(844);
  await shot(page, "classic-phone");

  await page.setViewportSize({ width: 640, height: 360 });
  await expectPageDoesNotScroll(page);
  const shortGuess = await page.getByTestId("guess-input").boundingBox();
  expect(shortGuess).not.toBeNull();
  expect(shortGuess!.y).toBeGreaterThanOrEqual(0);
  expect(shortGuess!.y + shortGuess!.height).toBeLessThanOrEqual(360);
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
  const shortHelp = await page.locator(".help-sheet").evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(shortHelp).toBeLessThanOrEqual(1);
  await shot(page, "short-landscape-help");
  await page.getByRole("button", { name: "Close help" }).click();
  await page.getByRole("button", { name: "Open the satchel" }).click();
  await expect(page.getByRole("dialog", { name: "Names" }).getByRole("button", { name: "Next" })).toBeVisible();
  const shortSatchel = await page.getByRole("dialog", { name: "Names" }).evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(shortSatchel).toBeLessThanOrEqual(1);
  await shot(page, "short-landscape-satchel");
});
