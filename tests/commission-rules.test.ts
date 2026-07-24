import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";
import { commissionAmount, commissionRules } from "../src/services/commission-rules";

test("calculates three commission levels for a 10,000 order", () => {
  const total = new Prisma.Decimal(10_000);
  assert.deepEqual(commissionRules.map((rule) => commissionAmount(total, rule.rate).toString()), ["500", "300", "100"]);
});

test("does not create a fourth commission rule", () => {
  assert.equal(commissionRules.length, 3);
});

test("rounds commission amounts to two decimal places", () => {
  assert.equal(commissionAmount(new Prisma.Decimal("99.99"), commissionRules[0].rate).toString(), "5");
});
