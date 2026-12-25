"use strict";

/**
 * Dependency-free arithmetic parser shared by the JARVIS UI and automated tests.
 * Deliberately does not use eval(), Function(), or dynamic code execution.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.JarvisCalculator = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function calculate(source) {
    if (typeof source !== "string") return null;
    // Do not let whitespace removal join separate numeric tokens (for example, "2 3" -> "23").
    if (/\\d\\s+\\d/.test(source)) return null;
    const text = source
      .replace(/[×]/g, "*")
      .replace(/÷/g, "/")
      .replace(/,/g, "")
      .replace(/\s+/g, "")
      .toLowerCase();

    if (!text || text.length > 200 || !/^[a-z0-9.+*/%^()-]+$/.test(text)) return null;
    let i = 0;

    const FUNCS = {
      sqrt: Math.sqrt, abs: Math.abs, round: Math.round,
      floor: Math.floor, ceil: Math.ceil, sin: Math.sin,
      cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log
    };

    function primary() {
      if (text[i] === "+" || text[i] === "-") {
        const sign = text[i++] === "-" ? -1 : 1;
        return sign * primary();
      }
      if (text[i] === "(") {
        i++;
        const value = expression();
        if (text[i++] !== ")") throw Error("paren");
        return value;
      }
      if (/[a-z]/.test(text[i] || "")) {
        const start = i;
        while (i < text.length && /[a-z]/.test(text[i])) i++;
        const ident = text.slice(start, i);
        if (ident === "pi") return Math.PI;
        if (ident === "e") return Math.E;
        if (Object.prototype.hasOwnProperty.call(FUNCS, ident) && text[i] === "(") {
          i++;
          const arg = expression();
          if (text[i++] !== ")") throw Error("paren");
          const result = FUNCS[ident](arg);
          if (!Number.isFinite(result)) throw Error("math");
          return result;
        }
        throw Error("ident");
      }
      const start = i;
      while (i < text.length && /[0-9.]/.test(text[i])) i++;
      if (start === i) throw Error("number");
      const value = Number(text.slice(start, i));
      if (!Number.isFinite(value)) throw Error("number");
      return value;
    }

    function power() {
      let value = primary();
      if (text[i] === "^") {
        i++;
        const right = power();
        value = Math.pow(value, right);
        if (!Number.isFinite(value)) throw Error("pow");
      }
      return value;
    }

    function term() {
      let value = power();
      while (i < text.length && /[*/%]/.test(text[i])) {
        const op = text[i++];
        const right = power();
        if ((op === "/" || op === "%") && right === 0) throw Error("zero");
        value = op === "*" ? value * right : op === "/" ? value / right : value % right;
        if (!Number.isFinite(value)) throw Error("math");
      }
      return value;
    }

    function expression() {
      let value = term();
      while (i < text.length && (text[i] === "+" || text[i] === "-")) {
        const op = text[i++];
        const right = term();
        value = op === "+" ? value + right : value - right;
        if (!Number.isFinite(value)) throw Error("math");
      }
      return value;
    }

    try {
      const result = expression();
      if (i !== text.length || !Number.isFinite(result)) return null;
      return String(Number(result.toFixed(8)));
    } catch {
      return null;
    }
  }

  return Object.freeze({ calculate });
});
