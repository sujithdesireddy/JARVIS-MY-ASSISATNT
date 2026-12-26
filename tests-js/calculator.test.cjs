"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { calculate } = require("../frontend/assets/js/core/calculator.js");

test("handles arithmetic precedence and parentheses", () => {
  assert.equal(calculate("2 + 3 * 4"), "14");
  assert.equal(calculate("(2 + 3) * 4"), "20");
});

test("supports powers, constants, and supported functions", () => {
  assert.equal(calculate("2^3^2"), "512");
  assert.equal(calculate("sqrt(144) + 2^3"), "20");
  assert.equal(calculate("sqrt(144) + 2^3."), "20");
  assert.equal(calculate("pi * 2"), String(Number((Math.PI * 2).toFixed(8))));
});

test("supports unary signs and display operators", () => {
  assert.equal(calculate("-5 + 2"), "-3");
  assert.equal(calculate("12 × 3 ÷ 2"), "18");
});

test("rejects malformed expressions and trailing input", () => {
  for (const value of ["", "2 +", "2 3", "1  2", "1..2", "sqrt(9", "unknown(2)", "2 + alert(1)"]) {
    assert.equal(calculate(value), null, value);
  }
});

test("rejects division by zero and non-finite results", () => {
  assert.equal(calculate("5 / 0"), null);
  assert.equal(calculate("sqrt(-1)"), null);
  assert.equal(calculate("10^1000"), null);
});

test("does not execute JavaScript input", () => {
  globalThis.__jarvisCalculatorTest = 0;
  assert.equal(calculate("globalThis.__jarvisCalculatorTest=1"), null);
  assert.equal(globalThis.__jarvisCalculatorTest, 0);
  delete globalThis.__jarvisCalculatorTest;
});

test("rejects non-string and oversized input", () => {
  assert.equal(calculate(null), null);
  assert.equal(calculate("1+".repeat(150)), null);
});
