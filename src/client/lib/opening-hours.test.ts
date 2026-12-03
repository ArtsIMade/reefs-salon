import assert from "node:assert/strict";
import { test } from "node:test";
import { openingHoursText } from "./opening-hours.ts";

test("opening hours: days in a row with the same hours are joined", () => {
  assert.equal(
    openingHoursText({ Monday: "closed", Tuesday: "10:00-20:00", Wednesday: "10:00-20:00", Thursday: "10:00-20:00",
      Friday: "10:00-20:00", Saturday: "10:00-20:00", Sunday: "10:00-16:00" }),
    "Mon closed · Tue–Sat 10:00-20:00 · Sun 10:00-16:00",
  );
  assert.equal(openingHoursText({ Monday: "09:00-17:00", Tuesday: "closed", Wednesday: "09:00-17:00" }),
    "Mon 09:00-17:00 · Tue closed · Wed 09:00-17:00");
});
