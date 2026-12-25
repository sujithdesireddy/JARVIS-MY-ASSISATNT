"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createNotesStore, limits } = require("../frontend/assets/js/core/notes-storage.js");
function memoryStorage(initial = null) {
  const values = new Map();
  if (initial !== null) values.set("jarvis.notes.v1", initial);
  return { getItem(key) { return values.has(key) ? values.get(key) : null; }, setItem(key, value) { values.set(key, String(value)); } };
}
test("adds, reads, exports, removes, and clears notes", () => {
  const store = createNotesStore(memoryStorage());
  assert.equal(store.add("  buy milk  ", "2026-01-01T00:00:00.000Z"), true);
  assert.deepEqual(store.getAll(), [{ text: "buy milk", createdAt: "2026-01-01T00:00:00.000Z" }]);
  assert.match(store.exportJSON(), /buy milk/);
  assert.equal(store.removeAt(0), true);
  assert.deepEqual(store.getAll(), []);
  assert.equal(store.clear(), true);
});
test("preserves the existing jarvis.notes.v1 format", () => {
  const store = createNotesStore(memoryStorage(JSON.stringify([{ text: "existing note", createdAt: "2025-12-01T10:00:00.000Z" }])));
  assert.equal(store.getAll()[0].text, "existing note");
  assert.equal(store.add("new note"), true);
  assert.equal(store.getAll().length, 2);
});
test("rejects empty, oversized, and non-text notes", () => {
  const store = createNotesStore(memoryStorage());
  assert.equal(store.add("   "), false);
  assert.equal(store.add("x".repeat(limits.maxNoteLength + 1)), false);
  assert.equal(store.add({ text: "object" }), false);
  assert.deepEqual(store.getAll(), []);
});
test("caps note count and validates deletion indexes", () => {
  const store = createNotesStore(memoryStorage());
  const many = Array.from({ length: limits.maxNotes }, (_, i) => ({ text: "note " + i, createdAt: "2026-01-01T00:00:00.000Z" }));
  assert.equal(store.replace(many), true);
  assert.equal(store.add("one too many"), false);
  assert.equal(store.removeAt(-1), false);
  assert.equal(store.removeAt(500), false);
  assert.equal(store.removeAt(0), true);
});
test("ignores malformed stored JSON and invalid stored records", () => {
  assert.deepEqual(createNotesStore(memoryStorage("{not json")).getAll(), []);
  const mixed = createNotesStore(memoryStorage(JSON.stringify([{ text: "valid", createdAt: "2026-01-01T00:00:00.000Z" }, { text: 42 }, null])));
  assert.deepEqual(mixed.getAll().map(note => note.text), ["valid"]);
});
test("validates imports before replacing current notes", () => {
  const store = createNotesStore(memoryStorage());
  assert.equal(store.add("keep this"), true);
  assert.equal(store.parseImport("not json").ok, false);
  assert.equal(store.parseImport(JSON.stringify([{ text: " " }])).ok, false);
  assert.equal(store.parseImport("x".repeat(limits.maxImportLength + 1)).ok, false);
  const parsed = store.parseImport(JSON.stringify([{ text: "imported" }]));
  assert.equal(parsed.ok, true);
  assert.equal(store.replace(parsed.notes), true);
  assert.deepEqual(store.getAll().map(note => note.text), ["imported"]);
});
test("handles unavailable or quota-limited storage safely", () => {
  const blocked = { getItem() { throw Error("blocked"); }, setItem() { throw Error("quota"); } };
  const store = createNotesStore(blocked);
  assert.deepEqual(store.getAll(), []);
  assert.equal(store.add("cannot persist"), false);
});
