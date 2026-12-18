import { test } from "node:test";
import assert from "node:assert/strict";
import { nightsBetween, overlaps, validateStay } from "./booking.ts";

test("nights", () => assert.equal(nightsBetween("2026-12-30", "2027-01-02"), 3));
test("back-to-back stays do not overlap", () => {
  assert.equal(overlaps({ checkIn: "2026-12-01", checkOut: "2026-12-05" }, { checkIn: "2026-12-05", checkOut: "2026-12-07" }), false);
  assert.equal(overlaps({ checkIn: "2026-12-01", checkOut: "2026-12-05" }, { checkIn: "2026-12-04", checkOut: "2026-12-07" }), true);
});
test("validation", () => {
  const ok = { checkIn: "2026-12-01", checkOut: "2026-12-03" };
  assert.equal(validateStay(ok, "2026-11-08", 6, 4), null);
  assert.match(validateStay(ok, "2026-12-02", 6, 4)!, /past/);
  assert.match(validateStay({ checkIn: "2026-12-03", checkOut: "2026-12-03" }, "2026-11-08", 6, 4)!, /after/);
  assert.match(validateStay(ok, "2026-11-08", 6, 7)!, /up to 6/);
  assert.match(validateStay({ checkIn: "x", checkOut: "y" }, "2026-11-08", 6, 1)!, /Invalid/);
});
