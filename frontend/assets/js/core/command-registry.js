"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JarvisCommandRegistry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function createRegistry(initialCommands = []) {
    const commands = [];
    const ids = new Set();
    function register(command) {
      if (!command || typeof command.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(command.id)) throw new TypeError("Command id must be a lowercase identifier.");
      if (ids.has(command.id)) throw new Error("Command already registered: " + command.id);
      const patterns = Array.isArray(command.patterns) ? command.patterns : [command.pattern];
      if (!patterns.length || patterns.some(pattern => !(pattern instanceof RegExp))) throw new TypeError("A command must provide regular-expression patterns.");
      const safePatterns = patterns.map(pattern => new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, "")));
      ids.add(command.id);
      commands.push(Object.freeze({ id: command.id, patterns: Object.freeze(safePatterns) }));
      return api;
    }
    function match(input) {
      if (typeof input !== "string") return null;
      const normalized = input.trim();
      if (!normalized) return null;
      for (const command of commands) {
        for (const pattern of command.patterns) {
          const result = pattern.exec(normalized);
          if (result) return Object.freeze({ id: command.id, match: result });
        }
      }
      return null;
    }
    const api = Object.freeze({ register, match, get size() { return commands.length; } });
    for (const command of initialCommands) register(command);
    return api;
  }
  function createDefaultRegistry() {
    return createRegistry([
      { id: "help", pattern: /^(help|commands|what can you do|సహాయం|ఏమి చేయగలవు)\??$/i },
      { id: "time", pattern: /^(what time is it|time|current time|సమయం|ఇప్పుడు టైమ్ ఎంత)\??$/i },
      { id: "date", pattern: /^(what is the date|date|today's date|today date|ఈరోజు తేదీ|తేదీ)\??$/i },
      { id: "privacy", patterns: [/^(privacy|is this private|what happens to my data|security)\??$/i, /^గోప్యత$/i] },
      { id: "greeting", pattern: /^(hello|hi|hey jarvis|హలో|నమస్కారం)[!. ]*$/i },
      { id: "stop-speaking", pattern: /^(stop speaking|be quiet|మాట్లాడటం ఆపు)$/i }
    ]);
  }
  return Object.freeze({ createRegistry, createDefaultRegistry });
});
