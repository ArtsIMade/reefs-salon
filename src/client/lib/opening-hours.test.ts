import assert from "node:assert/strict";
import { test } from "node:test";
import { openingHoursText } from "./opening-hours.ts";

test("opening hours: days in a row with the same hours are joined", () => {
  assert.equal(
    openingHoursText({ Monday: "closed", Tuesday: "10:00-20:00", Wednesday: "10:00-20:00", Thursday: "10:00-20:00",
      Friday: "10:00-20:00", Saturday: "10:00-20:00", Sunday: "10:00-16:00" }),
    "Mon closed · Tue–Sat 10:00 AM to 8:00 PM · Sun 10:00 AM to 4:00 PM",
  );
  assert.equal(openingHoursText({ Monday: "09:00-17:00", Tuesday: "closed", Wednesday: "09:00-17:00" }),
    "Mon 9:00 AM to 5:00 PM · Tue closed · Wed 9:00 AM to 5:00 PM");
});

test("opening hours: midnight and noon use the correct AM and PM labels", () => {
  assert.equal(openingHoursText({ Monday: "00:15-12:45" }), "Mon 12:15 AM to 12:45 PM");
});
