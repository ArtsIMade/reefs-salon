import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// The salon's about sentence and opening hours show on every public page (sign-in, booking…) WITHOUT signing in
// and WITHOUT the database, so a preview link shows them too.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("public pages show the about sentence and opening hours from salon.json, with no database call", () => {
  const info = read("./components/salon-info.tsx");
  assert.match(info, /from "\.\.\/\.\.\/salon\.json"/);
  assert.match(info, /salon\.about/);
  assert.match(info, /openingHoursText\(salon\.opening_hours\)/);
  assert.doesNotMatch(info, /fetch\(|\/api\//, "salon-info must not call the server");
  // Mounted around the whole app, so every page (and any new customer page) gets it.
  assert.match(read("./main.tsx"), /<SalonInfo \/>/);
  // Hidden only while the owner's pages are open.
  assert.match(read("./styles.css"), /html\[data-owner\] #salon-info\s*{\s*display:\s*none/);
  assert.match(read("./app.tsx"), /setAttribute\("data-owner"/);
  const salon = JSON.parse(read("../salon.json"));
  assert.ok(salon.about.length > 0 && Object.keys(salon.opening_hours).length === 7);
});
