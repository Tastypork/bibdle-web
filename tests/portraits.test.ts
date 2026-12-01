import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SKIP = new Set(["node_modules", ".git", "test-results", "playwright-report", "coverage"]);

function walk(dir: string, out: string[] = []): string[] {
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of names) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

describe("portrait assets", () => {
  it("does not ship bibdle-h1 art or a /portraits path", () => {
    const roots = ["src", "public", "dist"]
      .map((name) => join(process.cwd(), name))
      .filter((dir) => {
        try {
          return statSync(dir).isDirectory();
        } catch {
          return false;
        }
      });
    const files = roots.flatMap((dir) => walk(dir));
    const shipped = files.filter((file) => /bibdle-h1/i.test(file) || /[/\\]portraits[/\\]/i.test(file));
    expect(shipped).toEqual([]);
    const sources = files.filter((file) => /\.(ts|tsx|js|css|html|json|mjs)$/.test(file));
    const mentions = sources.filter((file) => readFileSync(file, "utf8").includes("/portraits/"));
    expect(mentions).toEqual([]);
  });
});