import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Class rule: every page says it is a demo. Any new .html page must carry the banner too.
const ROOT = new URL("../../", import.meta.url).pathname;
const SKIP = new Set(["node_modules", "dist", ".wrangler", ".git"]);

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

test("every page shows the Demo banner", () => {
  const pages = htmlFiles(ROOT);
  assert.ok(pages.length > 0);
  for (const page of pages) {
    assert.match(readFileSync(page, "utf8"), /id="demo-banner"[^>]*>Demo — bookings are not real</, page);
  }
});
