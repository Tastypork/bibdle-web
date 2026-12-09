import { expect, test, type Page } from "@playwright/test";
import { dismissHelp, expectInView, expectPageDoesNotScroll, guess, settle } from "./helpers";

const SIZES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

const GAMES = ["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"] as const;

/** Everything that draws text on screen, with its size. Hidden and empty nodes are skipped. */
async function smallestText(page: Page, root: string): Promise<{ size: number; text: string }> {
  return page.evaluate((selector) => {
    let smallest = { size: Infinity, text: "" };
    const scope = document.querySelector(selector);
    if (!scope) return { size: 0, text: `missing ${selector}` };
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? "";
      const parent = node.parentElement;
      if (!text || !parent) continue;
      const style = getComputedStyle(parent);
      const box = parent.getBoundingClientRect();
      if (style.visibility === "hidden" || style.display === "none" || box.width === 0 || box.height === 0) continue;
      if (parent.closest("[aria-hidden='true'], .sr-only")) continue;
      const size = parseFloat(style.fontSize);
      if (size < smallest.size) smallest = { size, text: text.slice(0, 40) };
    }
    return smallest;
  }, root);
}

/** Nothing is shrunk with a transform to make it fit. */
async function scaledElements(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("#root *"))) {
      if (el.getAnimations().length > 0) continue;
      const transform = getComputedStyle(el).transform;
      if (!transform || transform === "none") continue;
      const m = /matrix\(([^)]+)\)/.exec(transform);
      if (!m) continue;
      const [a, b, c, d] = m[1].split(",").map(Number);
      const scaleX = Math.hypot(a, b);
      const scaleY = Math.hypot(c, d);
      if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01) found.push(`${el.tagName}.${el.className} ${transform}`);
    }
    return found;
  });
}

/** Lists scroll by touch with no bar drawn. */
async function visibleScrollbars(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("#root *"))) {
      const style = getComputedStyle(el);
      const scrollsY = /auto|scroll/.test(style.overflowY);
      const scrollsX = /auto|scroll/.test(style.overflowX);
      if (!scrollsY && !scrollsX) continue;
      const barY = el.offsetWidth - el.clientWidth - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
      const barX = el.offsetHeight - el.clientHeight - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
      if (barY > 0.5 || barX > 0.5) found.push(`${el.tagName}.${el.className}`);
    }
    return found;
  });
}

async function expectSound(page: Page, root: string) {
  await expectPageDoesNotScroll(page);
  const smallest = await smallestText(page, root);
  expect(smallest.size, `smallest text: "${smallest.text}"`).toBeGreaterThanOrEqual(11);
  expect(await scaledElements(page)).toEqual([]);
  expect(await visibleScrollbars(page)).toEqual([]);
}

for (const size of SIZES) {
  const tag = `${size.width}x${size.height}`;

  test.describe(tag, () => {
    test.use({ viewport: size });

    test(`home fits with no scrolling at ${tag}`, async ({ page }) => {
      await page.goto("/?activity=1");
      await dismissHelp(page);
      await expect(page.getByTestId("home")).toBeVisible();
      for (const id of GAMES) {
        await expectInView(page, `card-${id}`);
        const card = await page.getByTestId(`card-${id}`).boundingBox();
        expect(card!.height, `${id} card height`).toBeGreaterThanOrEqual(44);
      }
      await expectInView(page, "home-streak");
      await expectInView(page, "home-countdown");
      await expectSound(page, '[data-testid="home"]');
    });

    test(`Classic board stays in reach through six guesses at ${tag}`, async ({ page }) => {
      await page.goto("/play/classic?activity=1");
      await dismissHelp(page);
      await expect(page.getByTestId("guess-input")).toBeVisible();
      await expectInView(page, "guess-input");
      await expectInView(page, "guess-submit");
      await expectSound(page, '[data-testid="game-classic"]');

      for (const name of ["Dolor Vale", "Sit Amet", "Ipsum Wren", "Gildor Moss", "Glenna Brook"]) {
        await guess(page, name);
        await expectInView(page, "guess-input");
        await expectInView(page, "guess-submit");
        await expectInView(page, "back");

        // The newest guess is open, in view, and its six tiles are big enough to read.
        const newest = page.getByTestId("guess-row").first();
        await expect(newest).toContainText(name);
        await expect(newest).toHaveAttribute("data-open", "true");
        const tiles = newest.getByTestId("tiles").getByRole("img");
        await expect(tiles).toHaveCount(6);
        const widths: number[] = [];
        for (const tile of await tiles.all()) {
          await expect(tile).toBeInViewport({ ratio: 0.99 });
          const box = await tile.boundingBox();
          expect(box!.width, `tile width after ${name}`).toBeGreaterThanOrEqual(28);
          expect(Math.abs(box!.width - box!.height), "tiles are square").toBeLessThanOrEqual(1);
          widths.push(box!.width);
        }
        expect(Math.max(...widths) - Math.min(...widths), "tiles are equal").toBeLessThanOrEqual(1);
      }
      await expectSound(page, '[data-testid="game-classic"]');

      // An older guess opens on a tap unless the screen already shows them all.
      const oldest = page.getByTestId("guess-row").last();
      if ((await oldest.getAttribute("data-open")) === "false") {
        await oldest.getByRole("button").click();
        await expect(oldest).toHaveAttribute("data-open", "true");
        await settle(page);
        await expect(oldest.getByTestId("tiles").getByRole("img").first()).toBeVisible();
      }

      // The last guess ends the game, and the way forward is on screen.
      await page.getByTestId("guess-input").fill("Lorem Hart");
      await page.getByTestId("guess-submit").click();
      const forward = page.getByRole("button", { name: "See your result" });
      await expect(forward).toBeInViewport({ ratio: 0.99 });
      await forward.click();
      await expect(page.getByTestId("result-card").getByRole("img")).toBeVisible();
      await settle(page);
      await expectInView(page, "next-game");
      await expect(page.getByRole("button", { name: "Save image" })).toBeInViewport({ ratio: 0.99 });
      await expectSound(page, '[data-testid="game-classic"]');
    });

    test(`the other four games fit at ${tag}`, async ({ page }) => {
      for (const game of ["quote", "emoji", "verse"] as const) {
        await page.goto(`/play/${game}?activity=1`);
        await dismissHelp(page);
        await expect(page.getByTestId(`game-${game}`)).toBeVisible();
        const names = game === "verse" ? ["Genesis", "Matthew", "Job"] : ["Lorem Hart", "Ipsum Wren", "Gildor Moss"];
        for (const name of names) await guess(page, name);
        await expectInView(page, "guess-input");
        await expectInView(page, "guess-submit");
        await expect(page.getByTestId("guess-row").first()).toBeInViewport({ ratio: 0.99 });
        await expectSound(page, `[data-testid="game-${game}"]`);
      }
      await page.goto("/play/scripture-or-shakespeare?activity=1");
      await dismissHelp(page);
      await expect(page.getByTestId("passage")).toBeVisible();
      for (const pick of ["Scripture", "Shakespeare"]) {
        await expect(page.getByRole("button", { name: pick, exact: true })).toBeInViewport({ ratio: 0.99 });
      }
      await expectSound(page, '[data-testid="game-scripture-or-shakespeare"]');
    });

    test(`leaderboard and guide fit at ${tag}`, async ({ page }) => {
      const wide = size.width >= 900 && size.height >= 560;
      await page.goto("/?activity=1");
      await dismissHelp(page);
      await page.getByTestId(wide ? "nav-leaderboard" : "tab-leaderboard").click();
      await expect(page.getByTestId("board-row").first()).toBeVisible();
      await expectSound(page, '[data-testid="leaderboard"]');
      await page.getByTestId(wide ? "nav-guide" : "tab-guide").click();
      await expect(page.getByTestId("guide-page")).toBeVisible();
      await expectSound(page, '[data-testid="guide"]');
    });
  });
}

test("the board stays usable with the keyboard up on a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/play/classic?activity=1");
  await dismissHelp(page);
  await guess(page, "Dolor Vale");
  await guess(page, "Sit Amet");
  // A phone keyboard takes a little under half the screen.
  await page.getByTestId("guess-input").tap();
  await page.setViewportSize({ width: 390, height: 460 });
  await expect(page.getByTestId("game-classic")).toHaveAttribute("data-typing", "true");
  await expectInView(page, "guess-input");
  await expectInView(page, "guess-submit");
  await expectPageDoesNotScroll(page);
  // Rows fold to one line each so both guesses stay on screen above the keyboard.
  for (const row of await page.getByTestId("guess-row").all()) {
    await expect(row).toHaveAttribute("data-open", "false");
    await expect(row).toBeInViewport({ ratio: 0.99 });
  }
  await page.getByTestId("guess-input").fill("jo");
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  await expect(list.getByRole("option").first()).toBeInViewport({ ratio: 0.99 });
  await context.close();
});

test("the tiny picture-in-picture view shows the row and nothing to tap", async ({ page }) => {
  await page.setViewportSize({ width: 240, height: 135 });
  await page.goto("/?activity=1");
  await expect(page.getByTestId("pip")).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
  await expectPageDoesNotScroll(page);
});

test("reduced motion still shows every tile", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/play/classic?activity=1");
  await dismissHelp(page);
  await guess(page, "Dolor Vale");
  const tiles = page.getByTestId("guess-row").first().getByTestId("tiles").getByRole("img");
  await expect(tiles).toHaveCount(6);
  for (const tile of await tiles.all()) {
    await expect(tile).toBeVisible();
    expect(await tile.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  }
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  await context.close();
});
