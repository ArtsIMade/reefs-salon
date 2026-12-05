import assert from "node:assert/strict";
import { test } from "node:test";
import { startApp } from "./test-helpers.ts";

test("only the Reefs facials are active after applying the migrations", async (t) => {
  const { owner } = await startApp(t);
  const { status, body } = await owner("GET", "/api/services");

  assert.equal(status, 200);
  const services: { name: string; duration: number; price: number; active: number }[] = body.services;
  assert.deepEqual(
    services.filter(({ active }) => active === 1).map(({ name, duration, price }) => [name, duration, price]),
    [
      ["Classic Express Facial", 30, 60],
      ["Deep Cleansing Facial", 60, 110],
      ["Hydra-Infusion Facial", 60, 175],
      ["Microdermabrasion Treatment", 45, 130],
    ],
  );
  assert.equal(services.filter(({ active }) => active === 0).length, 6);
});
