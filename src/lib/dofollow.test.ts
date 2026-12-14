import assert from "node:assert/strict";
import { test } from "node:test";
import { dofollowAfterCheck } from "./dofollow";

const free = (backlink_verified: boolean) => ({ is_paid: false, backlink_verified });

test("approving a free listing follows the backlink", () => {
  assert.equal(dofollowAfterCheck(free(false), true, true), true);
  assert.equal(dofollowAfterCheck(free(true), true, true), true);
  assert.equal(dofollowAfterCheck(free(true), false, true), false);
});

test("a re-check acts only when the backlink appeared or disappeared", () => {
  assert.equal(dofollowAfterCheck(free(true), false, false), false);
  assert.equal(dofollowAfterCheck(free(false), true, false), true);
  assert.equal(dofollowAfterCheck(free(true), true, false), null);
  assert.equal(dofollowAfterCheck(free(false), false, false), null);
});

test("paid listings are never changed", () => {
  for (const approving of [true, false]) {
    assert.equal(dofollowAfterCheck({ is_paid: true, backlink_verified: true }, false, approving), null);
  }
});
