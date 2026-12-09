import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, type Page } from "@playwright/test";

/** 1 by 1 PNG. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/**
 * Stands in for the Discord CDN. It runs on its own port, so the app sees it as another origin
 * and the canvas rules are the real ones. Page routes cannot do this job, because the mock
 * API's service worker passes image requests through where Playwright does not see them.
 */
let cdn: Server;
let origin = "";
const asked: string[] = [];

test.beforeAll(async () => {
  cdn = createServer((request, response) => {
    asked.push(request.url ?? "");
    if (request.url === "/open.png") {
      response.writeHead(200, { "content-type": "image/png", "access-control-allow-origin": "*" });
      response.end(PNG);
    } else if (request.url === "/closed.png") {
      response.writeHead(200, { "content-type": "image/png" });
      response.end(PNG);
    } else {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise<void>((resolve) => cdn.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(cdn.address() as AddressInfo).port}`;
});

test.afterAll(async () => {
  await new Promise((resolve) => cdn.close(resolve));
});

async function finishClassic(page: Page, avatar: string) {
  await page.goto(`/play/classic?activity=1&mock_avatar=${encodeURIComponent(`${origin}/${avatar}`)}`);
  await page.getByRole("button", { name: "Close help" }).click();
  await page.getByTestId("guess-input").fill("Lorem Hart");
  await page.getByTestId("guess-submit").click();
  await page.getByRole("button", { name: "See your result" }).click();
}

async function cardBytes(page: Page): Promise<number> {
  const image = page.getByTestId("result-card").getByRole("img", { name: /Classic: solved/ });
  await expect(image).toBeVisible();
  const src = await image.getAttribute("src");
  return page.evaluate(async (url) => (await (await fetch(url!)).blob()).size, src);
}

for (const [avatar, title] of [
  ["open.png", "an avatar from another origin"],
  ["closed.png", "an avatar the browser will not share with the canvas"],
  ["gone.png", "an avatar that is missing"],
] as const) {
  test(`the result card exports with ${title}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await finishClassic(page, avatar);
    const bytes = await cardBytes(page);
    expect(asked).toContain(`/${avatar}`);
    expect(bytes).toBeGreaterThan(20_000);
    expect(bytes).toBeLessThan(4_000_000);
    await expect(page.locator(".card-failed")).toHaveCount(0);
    await expect(page.getByText("The card could not be drawn.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save image" })).toBeEnabled();
    expect(errors).toEqual([]);
  });
}
