import { mkdirSync, writeFileSync } from "node:fs";

const raw = process.env.BIBDLE_API_ORIGIN?.trim().replace(/\/$/, "") ?? "";
const lines = [];

if (raw) {
  let origin;
  try {
    origin = new URL(raw);
  } catch {
    console.error("BIBDLE_API_ORIGIN must be an absolute https URL");
    process.exit(1);
  }
  if (origin.protocol !== "https:") {
    console.error("BIBDLE_API_ORIGIN must use https");
    process.exit(1);
  }
  if (origin.username || origin.password) {
    console.error("BIBDLE_API_ORIGIN must not include credentials");
    process.exit(1);
  }
  lines.push(`/api/*  ${origin.origin}/api/:splat  200`);
  console.log(`Proxying /api/* to ${origin.origin}`);
} else {
  console.log("BIBDLE_API_ORIGIN is unset; /api/* is not proxied");
}

lines.push("/*  /index.html  200");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/_redirects", `${lines.join("\n")}\n`);
