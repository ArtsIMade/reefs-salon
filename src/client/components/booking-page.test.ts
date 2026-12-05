import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the booking page shows the yellow nail polish notice above the form", () => {
  const page = readFileSync(new URL("./booking-page.tsx", import.meta.url), "utf8");
  const notice = page.match(/<section[^>]*aria-labelledby="booking-notice"[^>]*>[\s\S]*?<\/section>/);
  assert.ok(notice);
  assert.match(notice[0], /bg-\[#ffee8c\]/);
  assert.match(notice[0], /<h2[^>]*id="booking-notice"[^>]*>NOTICE!<\/h2>/);
  assert.ok(notice[0].includes("<p>Get a FREE basic nail polish when book an appointment!</p>"));
  assert.ok(notice.index! < page.indexOf("<form"));
});
