"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JarvisNotes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const DEFAULT_KEY = "jarvis.notes.v1";
  const MAX_NOTES = 500;
  const MAX_NOTE_LENGTH = 2000;
  const MAX_IMPORT_LENGTH = 1000000;

  function normalizeNote(value) {
    if (!value || typeof value !== "object" || Array.isArray(value) || typeof value.text !== "string") return null;
    const text = value.text.trim();
    if (!text || text.length > MAX_NOTE_LENGTH) return null;
    const createdAt = typeof value.createdAt === "string" && Number.isFinite(Date.parse(value.createdAt))
      ? value.createdAt : new Date(0).toISOString();
    return { text, createdAt };
  }
  function normalizeImport(value) {
    if (!Array.isArray(value) || value.length > MAX_NOTES) return null;
    const notes = value.map(normalizeNote);
    return notes.every(Boolean) ? notes : null;
  }
  function createNotesStore(storage, key = DEFAULT_KEY) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") throw new TypeError("A Storage-compatible object is required.");
    if (typeof key !== "string" || !key.trim()) throw new TypeError("A non-empty storage key is required.");
    function getAll() {
      try {
        const raw = storage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(normalizeNote).filter(Boolean) : [];
      } catch { return []; }
    }
    function replace(notes) {
      const normalized = normalizeImport(notes);
      if (!normalized) return false;
      try { storage.setItem(key, JSON.stringify(normalized)); return true; }
      catch { return false; }
    }
    function add(text, createdAt = new Date().toISOString()) {
      const note = normalizeNote({ text, createdAt });
      if (!note) return false;
      const notes = getAll();
      if (notes.length >= MAX_NOTES) return false;
      notes.push(note);
      return replace(notes);
    }
    function removeAt(index) {
      const notes = getAll();
      if (!Number.isInteger(index) || index < 0 || index >= notes.length) return false;
      notes.splice(index, 1);
      return replace(notes);
    }
    function clear() { return replace([]); }
    function exportJSON() { return JSON.stringify(getAll(), null, 2); }
    function parseImport(serialized) {
      if (typeof serialized !== "string" || serialized.length > MAX_IMPORT_LENGTH) return { ok: false, error: "The file is too large or is not valid text." };
      try {
        const notes = normalizeImport(JSON.parse(serialized));
        if (!notes) return { ok: false, error: "The file must contain up to 500 valid notes, each no longer than 2,000 characters." };
        return { ok: true, notes };
      } catch { return { ok: false, error: "That file is not valid JARVIS notes JSON." }; }
    }
    return Object.freeze({ getAll, add, replace, removeAt, clear, exportJSON, parseImport });
  }
  return Object.freeze({ createNotesStore, limits: Object.freeze({ maxNotes: MAX_NOTES, maxNoteLength: MAX_NOTE_LENGTH, maxImportLength: MAX_IMPORT_LENGTH }) });
});
