import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { reconcile } from "../examples/reconcile-history.mjs";
const fixture = JSON.parse(await readFile(new URL("../examples/reconcile-history.fixture.json", import.meta.url), "utf8"));
test("matches time-aligned values without inventing a zero offset", () => {
  const [ok] = reconcile(fixture);
  assert.equal(ok.status, "matched");
  assert.equal(ok.priceOffsetSec, -2);
  assert.equal(ok.blockOffsetSec, -1);
});
test("keeps missing observations explicitly null", () => {
  const [, missing] = reconcile(fixture);
  assert.deepEqual(missing.issues, ["missing_price"]);
  assert.equal(missing.historicalUsd, null);
});
test("marks stale prices and absent blocks for review", () => {
  const [, , stale] = reconcile(fixture);
  assert.deepEqual(stale.issues, ["stale_price", "missing_block"]);
  assert.equal(stale.priceOffsetSec, -402);
  assert.equal(stale.blockHeight, null);
});
