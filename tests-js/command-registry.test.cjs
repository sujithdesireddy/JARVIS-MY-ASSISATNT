"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRegistry, createDefaultRegistry } = require("../frontend/assets/js/core/command-registry.js");

test("recognizes common English command aliases", () => {
  const registry = createDefaultRegistry();
  assert.equal(registry.match("  HELP  ").id, "help");
  assert.equal(registry.match("what time is it?").id, "time");
  assert.equal(registry.match("today's date").id, "date");
  assert.equal(registry.match("be quiet").id, "stop-speaking");
});

test("recognizes supported Telugu command aliases", () => {
  const registry = createDefaultRegistry();
  assert.equal(registry.match("సహాయం").id, "help");
  assert.equal(registry.match("ఇప్పుడు టైమ్ ఎంత").id, "time");
  assert.equal(registry.match("తేదీ").id, "date");
  assert.equal(registry.match("గోప్యత").id, "privacy");
  assert.equal(registry.match("నమస్కారం").id, "greeting");
});

test("returns null for unknown, empty, and non-string input", () => {
  const registry = createDefaultRegistry();
  assert.equal(registry.match("launch the rocket"), null);
  assert.equal(registry.match("  "), null);
  assert.equal(registry.match(null), null);
});

test("preserves capture groups for parameterized commands", () => {
  const registry = createRegistry([{ id: "search", pattern: /^search (.+)$/i }]);
  assert.equal(registry.match("Search local weather").match[1], "local weather");
});

test("removes stateful flags so repeated matching is deterministic", () => {
  const registry = createRegistry([{ id: "ping", pattern: /^ping$/gy }]);
  assert.equal(registry.match("ping").id, "ping");
  assert.equal(registry.match("ping").id, "ping");
});

test("rejects duplicate IDs, invalid IDs, and missing patterns", () => {
  const registry = createRegistry([{ id: "help", pattern: /^help$/ }]);
  assert.throws(() => registry.register({ id: "help", pattern: /^assist$/ }), /already registered/);
  assert.throws(() => registry.register({ id: "Not Valid", pattern: /^x$/ }), /lowercase identifier/);
  assert.throws(() => registry.register({ id: "missing" }), /regular-expression/);
});

test("allows safe registration of additional commands", () => {
  const registry = createDefaultRegistry();
  registry.register({ id: "weather", patterns: [/^weather$/i, /^వాతావరణం$/] });
  assert.equal(registry.match("WEATHER").id, "weather");
  assert.equal(registry.match("వాతావరణం").id, "weather");
  assert.equal(registry.size, 7);
});
