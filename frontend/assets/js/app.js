(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("command-form");
  const input = $("command-input");
  const conversation = $("conversation");
  const status = $("status");
  const timerBadge = $("timer-badge");
  const privacyPill = $("privacy-pill");
  const micButton = $("mic-button");
  const voiceToggle = $("voice-toggle");
  const langToggle = $("lang-toggle");
  const aiToggle = $("ai-toggle");
  const clearChatBtn = $("clear-chat");

  const STORAGE_KEY = "jarvis.notes.v1";
  const MAX_HISTORY = 10;

  let voiceReplies = false;
  let language = "en-IN";
  let recognition = null;
  let googleConnected = false;
  let googleModel = null;
  let useGoogleAI = false;
  let csrfToken = "";
  let chatHistory = [];
  let commandHistory = [];
  let commandHistoryIdx = -1;
  let activeTimer = null;

  function updateClock() {
    const now = new Date();
    $("clock").textContent = new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata"
    }).format(now);
    $("date").textContent = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata"
    }).format(now);
  }
  updateClock();
  setInterval(updateClock, 1000);

  $("network-state").textContent = navigator.onLine ? "Connection available" : "Offline";
  addEventListener("online", () => { $("network-state").textContent = "Connection available"; });
  addEventListener("offline", () => { $("network-state").textContent = "Offline"; });

  function updateModeUI() {
    if (googleConnected && useGoogleAI) {
      privacyPill.textContent = "";
      const dot = document.createElement("span");
      dot.className = "dot";
      privacyPill.append(dot, document.createTextNode(" GOOGLE AI · LOCAL"));
      privacyPill.classList.add("ai-active");
      aiToggle.textContent = "Google AI: On";
      aiToggle.setAttribute("aria-pressed", "true");
    } else if (googleConnected && !useGoogleAI) {
      privacyPill.textContent = "";
      const dot = document.createElement("span");
      dot.className = "dot";
      privacyPill.append(dot, document.createTextNode(" LOCAL MODE"));
      privacyPill.classList.remove("ai-active");
      aiToggle.textContent = "Google AI: Paused";
      aiToggle.setAttribute("aria-pressed", "false");
    } else {
      privacyPill.textContent = "";
      const dot = document.createElement("span");
      dot.className = "dot";
      privacyPill.append(dot, document.createTextNode(" LOCAL MODE"));
      privacyPill.classList.remove("ai-active");
      aiToggle.textContent = "Google AI: Setup";
      aiToggle.setAttribute("aria-pressed", "false");
    }
  }

  async function refreshServerStatus() {
    try {
      const res = await fetch("/api/status", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) throw new Error("status");
      const data = await res.json();
      googleConnected = Boolean(data.googleConnected);
      googleModel = data.model || null;
      csrfToken = typeof data.csrfToken === "string" ? data.csrfToken : "";
      useGoogleAI = googleConnected;
    } catch {
      googleConnected = false;
      useGoogleAI = false;
    }
    updateModeUI();
  }
  refreshServerStatus();

  function addMessage(who, text, options = {}) {
    const article = document.createElement("article");
    article.className = "message " + (who === "JARVIS" ? "jarvis-message" : "user-message");

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = who === "JARVIS" ? "J" : "Y";

    const body = document.createElement("div");
    const label = document.createElement("strong");
    label.textContent = who;
    const p = document.createElement("p");
    p.textContent = text;
    body.append(label, p);

    if (Array.isArray(options.links) && options.links.length) {
      const row = document.createElement("div");
      row.className = "action-row";
      for (const item of options.links) {
        try {
          const parsed = new URL(item.url);
          if (parsed.protocol !== "https:") continue;
          const a = document.createElement("a");
          a.className = "action-link";
          a.href = parsed.href;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = item.label;
          row.append(a);
        } catch {
          // Ignore invalid URLs
        }
      }
      if (row.childElementCount > 0) body.append(row);
    }

    if (options.confirm) {
      const row = document.createElement("div");
      row.className = "action-row";
      const yesBtn = document.createElement("button");
      yesBtn.type = "button";
      yesBtn.className = "confirm-btn danger";
      yesBtn.textContent = options.confirm.yesLabel || "Confirm";
      const noBtn = document.createElement("button");
      noBtn.type = "button";
      noBtn.className = "confirm-btn";
      noBtn.textContent = "Cancel";

      yesBtn.addEventListener("click", () => {
        row.remove();
        options.confirm.onConfirm();
      });
      noBtn.addEventListener("click", () => {
        row.remove();
        addMessage("JARVIS", language === "te-IN" ? "రద్దు చేయబడింది." : "Cancelled.");
      });
      row.append(yesBtn, noBtn);
      body.append(row);
    }

    article.append(avatar, body);
    conversation.append(article);
    conversation.scrollTop = conversation.scrollHeight;

    chatHistory.push({ role: who, text });
    if (chatHistory.length > MAX_HISTORY * 2) {
      chatHistory = chatHistory.slice(-MAX_HISTORY);
    }

    if (who === "JARVIS" && voiceReplies && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      speechSynthesis.speak(utterance);
    }
  }

  function getNotes() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function saveNotes(notes) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      return true;
    } catch {
      return false;
    }
  }

  // Safe recursive-descent math parser: supports + - * / % ^, parentheses, pi/e, and basic Math functions.
  // Never evaluates user text as JavaScript.
  function calculate(source) {
    const text = source
      .replace(/[×]/g, "*")
      .replace(/÷/g, "/")
      .replace(/,/g, "")
      .replace(/\s+/g, "")
      .toLowerCase();

    if (!text || !/^[a-z0-9.+*/%^()-]+$/.test(text)) return null;
    let i = 0;

    const FUNCS = {
      sqrt: Math.sqrt,
      abs: Math.abs,
      round: Math.round,
      floor: Math.floor,
      ceil: Math.ceil,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      log: Math.log10,
      ln: Math.log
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
      if (/[a-z]/.test(text[i])) {
        const start = i;
        while (i < text.length && /[a-z]/.test(text[i])) i++;
        const ident = text.slice(start, i);
        if (ident === "pi") return Math.PI;
        if (ident === "e") return Math.E;
        if (ident in FUNCS && text[i] === "(") {
          i++;
          const arg = expression();
          if (text[i++] !== ")") throw Error("paren");
          const res = FUNCS[ident](arg);
          if (!Number.isFinite(res)) throw Error("math");
          return res;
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
      }
      return value;
    }

    function expression() {
      let value = term();
      while (i < text.length && (text[i] === "+" || text[i] === "-")) {
        const op = text[i++];
        const right = term();
        value = op === "+" ? value + right : value - right;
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

  function convertUnits(raw) {
    const m = raw.trim().match(/^convert\s+(-?\d+(?:\.\d+)?)\s*([a-zA-Z]+)\s+(?:to|in)\s+([a-zA-Z]+)$/i);
    if (!m) return null;
    const val = Number(m[1]);
    const from = m[2].toLowerCase();
    const to = m[3].toLowerCase();
    if (!Number.isFinite(val)) return null;

    const length = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, mi: 1609.344 };
    const weight = { mg: 0.001, g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 };
    const data = { kb: 1, mb: 1024, gb: 1024 ** 2, tb: 1024 ** 3 };

    if (from in length && to in length) {
      const out = (val * length[from]) / length[to];
      return `${val} ${from} = ${Number(out.toFixed(6))} ${to}`;
    }
    if (from in weight && to in weight) {
      const out = (val * weight[from]) / weight[to];
      return `${val} ${from} = ${Number(out.toFixed(6))} ${to}`;
    }
    if (from in data && to in data) {
      const out = (val * data[from]) / data[to];
      return `${val} ${from.toUpperCase()} = ${Number(out.toFixed(6))} ${to.toUpperCase()}`;
    }
    if (["c", "f", "k"].includes(from) && ["c", "f", "k"].includes(to)) {
      let c = val;
      if (from === "f") c = (val - 32) * (5 / 9);
      if (from === "k") c = val - 273.15;
      let out = c;
      if (to === "f") out = c * (9 / 5) + 32;
      if (to === "k") out = c + 273.15;
      return `${val}°${from.toUpperCase()} = ${Number(out.toFixed(2))}°${to.toUpperCase()}`;
    }
    return null;
  }

  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.46);
    } catch {
      // Ignore audio errors
    }
  }

  function startTimer(seconds, label) {
    if (activeTimer) {
      clearInterval(activeTimer.intervalId);
      activeTimer = null;
    }
    const endAt = Date.now() + seconds * 1000;
    const render = () => {
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      const mins = Math.floor(rem / 60);
      const secs = rem % 60;
      timerBadge.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      timerBadge.classList.remove("hidden");
      if (rem <= 0) {
        clearInterval(activeTimer.intervalId);
        activeTimer = null;
        timerBadge.classList.add("hidden");
        playChime();
        addMessage("JARVIS", `Timer finished${label ? `: ${label}` : ""}.`);
      }
    };
    const intervalId = setInterval(render, 500);
    activeTimer = { intervalId, label };
    render();
  }

  function exportNotes() {
    const notes = getNotes();
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jarvis-notes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function askGoogleGemini(message) {
    status.textContent = "Thinking";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({
          message,
          language,
          history: chatHistory.slice(0, -1).slice(-MAX_HISTORY)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        addMessage("JARVIS", data.error || "Google AI request failed.");
        return;
      }
      addMessage("JARVIS", data.reply);
    } catch {
      addMessage("JARVIS", "Could not reach the local JARVIS server. Make sure server.py is running.");
    } finally {
      status.textContent = "Ready";
    }
  }

  function handleLocalCommand(command) {
    const c = command.trim();
    const te = language === "te-IN";

    if (!c) {
      return { text: te ? "దయచేసి ఒక ఆదేశాన్ని టైప్ చేయండి లేదా చెప్పండి." : "Please type or say a command." };
    }

    if (/^(help|commands|what can you do|సహాయం|ఏమి చేయగలవు)\??$/i.test(c)) {
      return {
        text: te
          ? "నేను సమయం/తేదీ చెప్పగలను, నోట్స్ సేవ్/శోధించ/తొలగించగలను, లెక్కలు & యూనిట్ మార్పిడి చేయగలను, టైమర్ పెట్టగలను, Google శోధన లింకులు ఇవ్వగలను, మరియు Google Gemini AI ద్వారా సమాధానాలు ఇవ్వగలను."
          : "Local commands:\n• Time & date: “what time is it”, “date”\n• Notes: “save a note ...”, “show notes”, “find note ...”, “delete note 1”, “clear notes”, “export notes”\n• Math & Units: “calculate sqrt(144) + 2^3”, “convert 10 km to mi”\n• Timers: “set timer 5m tea”, “cancel timer”\n• Google: “google <query>”, “youtube <query>”, “maps <place>”, “open gmail”, “google status”\n\nWhen Google AI is connected, ask any natural-language question directly."
      };
    }

    if (/^(what time is it|time|current time|సమయం|ఇప్పుడు టైమ్ ఎంత)\??$/i.test(c)) {
      return {
        text: (te ? "ఇప్పుడు సమయం " : "It is ") +
          new Intl.DateTimeFormat(te ? "te-IN" : "en-IN", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: "Asia/Kolkata"
          }).format(new Date()) + "."
      };
    }

    if (/^(what is the date|date|today's date|today date|ఈరోజు తేదీ|తేదీ)\??$/i.test(c)) {
      return {
        text: (te ? "ఈరోజు " : "Today is ") +
          new Intl.DateTimeFormat(te ? "te-IN" : "en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata"
          }).format(new Date()) + "."
      };
    }

    const noteMatch =
      c.match(/^(?:save|add|remember)(?: a)? note\s+(.+)$/i) ||
      c.match(/^(?:నోట్ రాయు|నోట్ సేవ్ చేయి|గుర్తుంచుకో)\s+(.+)$/i);
    if (noteMatch) {
      const notes = getNotes();
      notes.push({ text: noteMatch[1].trim(), createdAt: new Date().toISOString() });
      if (!saveNotes(notes)) {
        return { text: te ? "నోట్ సేవ్ కాలేదు. బ్రౌజర్ స్టోరేజ్ అందుబాటులో లేదేమో." : "I couldn't save that note. Device storage may be full or disabled." };
      }
      return { text: te ? `ఈ డివైస్‌లో నోట్ సేవ్ చేశాను: “${noteMatch[1].trim()}”.` : `Saved locally on this device: “${noteMatch[1].trim()}”.` };
    }

    if (/^(show|my|list) notes\??$/i.test(c) || /^(నా నోట్స్|నోట్స్ చూపించు)\??$/i.test(c)) {
      const notes = getNotes();
      return {
        text: notes.length
          ? (te ? "మీ నోట్స్:\n" : "Your saved notes:\n") + notes.map((n, i) => `${i + 1}. ${n.text}`).join("\n")
          : (te ? "ఇంకా నోట్స్ లేవు." : "You don't have any saved notes yet.")
      };
    }

    const findNoteMatch = c.match(/^(?:find|search) notes?\s+(.+)$/i);
    if (findNoteMatch) {
      const q = findNoteMatch[1].trim().toLowerCase();
      const matches = getNotes()
        .map((n, i) => ({ idx: i + 1, text: n.text }))
        .filter((n) => n.text.toLowerCase().includes(q));
      return {
        text: matches.length
          ? "Matching notes:\n" + matches.map((m) => `${m.idx}. ${m.text}`).join("\n")
          : `No notes matched “${findNoteMatch[1].trim()}”.`
      };
    }

    const delNoteMatch = c.match(/^(?:delete|remove) note\s+(\d+)$/i);
    if (delNoteMatch) {
      const idx = Number(delNoteMatch[1]) - 1;
      const notes = getNotes();
      if (idx < 0 || idx >= notes.length) {
        return { text: `Note #${delNoteMatch[1]} does not exist.` };
      }
      const targetText = notes[idx].text;
      return {
        text: `Delete note #${idx + 1}: “${targetText}”?`,
        confirm: {
          yesLabel: "Delete note",
          onConfirm: () => {
            const current = getNotes();
            if (idx < current.length) {
              current.splice(idx, 1);
              saveNotes(current);
              addMessage("JARVIS", `Deleted note #${idx + 1}.`);
            }
          }
        }
      };
    }

    if (/^(clear|delete|remove) notes\??$/i.test(c) || /^నోట్స్ తొలగించు$/i.test(c)) {
      const notes = getNotes();
      if (!notes.length) return { text: "You don't have any saved notes to clear." };
      return {
        text: `Are you sure you want to delete all ${notes.length} saved notes?`,
        confirm: {
          yesLabel: "Delete all notes",
          onConfirm: () => {
            saveNotes([]);
            addMessage("JARVIS", "All saved notes have been cleared.");
          }
        }
      };
    }

    if (/^export notes$/i.test(c)) {
      const notes = getNotes();
      if (!notes.length) return { text: "You have no notes to export." };
      exportNotes();
      return { text: `Exported ${notes.length} note(s) to jarvis-notes.json.` };
    }

    const timerMatch = c.match(/^(?:set timer|timer|remind me in)\s+(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours)(?:\s+(?:to|for)?\s*(.+))?$/i);
    if (timerMatch) {
      const amount = Number(timerMatch[1]);
      const unit = timerMatch[2].toLowerCase();
      const mult = unit.startsWith("h") ? 3600 : unit.startsWith("m") ? 60 : 1;
      const totalSec = amount * mult;
      if (!Number.isFinite(totalSec) || totalSec <= 0 || totalSec > 86400) {
        return { text: "Please choose a timer duration between 1 second and 24 hours." };
      }
      const label = (timerMatch[3] || "").trim();
      startTimer(totalSec, label);
      return { text: `Timer set for ${amount} ${unit}${label ? ` (${label})` : ""}.` };
    }

    if (/^(cancel|stop) timer$/i.test(c)) {
      if (!activeTimer) return { text: "There is no active timer." };
      clearInterval(activeTimer.intervalId);
      activeTimer = null;
      timerBadge.classList.add("hidden");
      return { text: "Timer cancelled." };
    }

    const conv = convertUnits(c);
    if (conv) return { text: conv };

    const mathMatch =
      c.match(/^(?:calculate|compute|what is)\s+(.+)\??$/i) ||
      c.match(/^(?:లెక్కించు|ఎంత)\s+(.+)\??$/i);
    if (mathMatch) {
      const result = calculate(mathMatch[1].replace(/\?$/, ""));
      return {
        text: result === null
          ? (te ? "ఆ లెక్కను అర్థం చేసుకోలేకపోయాను. ఉదాహరణ: 24 * 6" : "I couldn't interpret that calculation. Try e.g. sqrt(144) + 2^3.")
          : (te ? "సమాధానం " : "The answer is ") + result + "."
      };
    }

    if (/^google status$/i.test(c)) {
      if (googleConnected) {
        return {
          text: `Google Gemini AI is connected (model: ${googleModel || "gemini-2.5-flash"}). Your API key stays on the local Python server and is never sent to the browser.`
        };
      }
      return {
        text: "Google Gemini AI is not configured yet.\n\nTo connect it securely:\n1. Copy .env.example to .env\n2. Add your GEMINI_API_KEY in .env\n3. Restart python server.py\n\nMeanwhile, you can still use “google <query>”, “youtube <query>”, “maps <place>”, and “open gmail”."
      };
    }

    const googleSearchMatch = c.match(/^(?:google|search google|search)\s+(.+)$/i);
    if (googleSearchMatch) {
      const q = googleSearchMatch[1].trim();
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      return {
        text: `Google Search link ready for “${q}”:`,
        links: [{ label: `Search Google: ${q} ↗`, url }]
      };
    }

    const ytMatch = c.match(/^(?:youtube|search youtube)\s+(.+)$/i);
    if (ytMatch) {
      const q = ytMatch[1].trim();
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      return {
        text: `YouTube search ready for “${q}”:`,
        links: [{ label: `Search YouTube: ${q} ↗`, url }]
      };
    }

    const mapsMatch = c.match(/^(?:maps|google maps|locate)\s+(.+)$/i);
    if (mapsMatch) {
      const q = mapsMatch[1].trim();
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
      return {
        text: `Google Maps link ready for “${q}”:`,
        links: [{ label: `Open in Google Maps ↗`, url }]
      };
    }

    if (/^open (?:gmail|google apps|google calendar|google drive)$/i.test(c)) {
      return {
        text: "Quick links to your Google apps:",
        links: [
          { label: "Gmail ↗", url: "https://mail.google.com/" },
          { label: "Google Calendar ↗", url: "https://calendar.google.com/" },
          { label: "Google Drive ↗", url: "https://drive.google.com/" },
          { label: "Google Search ↗", url: "https://www.google.com/" }
        ]
      };
    }

    if (/^(privacy|is this private|what happens to my data|security)\??$/i.test(c) || /^గోప్యత$/i.test(c)) {
      return {
        text: te
          ? "మీ నోట్స్ ఈ బ్రౌజర్‌లోనే ఉంటాయి. ట్రాకింగ్ లేదా బ్యాక్‌గ్రౌండ్ రికార్డింగ్ లేదు. Google AI కీ సర్వర్‌లో మాత్రమే ఉంటుంది."
          : "Security & Privacy:\n• Notes stay in this browser's local storage.\n• Strict Content-Security-Policy, CSRF tokens, Host/Origin checks, and rate limiting protect the local server.\n• If Google Gemini is enabled, your API key stays on the server in .env and is never exposed to browser JavaScript.\n• Destructive actions (like deleting notes) require your explicit confirmation."
      };
    }

    if (/^(hello|hi|hey jarvis|హలో|నమస్కారం)[!. ]*$/i.test(c)) {
      return { text: te ? "నమస్కారం! నేను సిద్ధంగా ఉన్నాను." : "Hello. I'm ready to help." };
    }

    if (/^(stop speaking|be quiet|మాట్లాడటం ఆపు)$/i.test(c)) {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      return { text: te ? "సరే." : "Voice output stopped." };
    }

    return null;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;

    commandHistory.unshift(value);
    if (commandHistory.length > 30) commandHistory.pop();
    commandHistoryIdx = -1;

    addMessage("YOU", value);
    input.value = "";
    status.textContent = "Working";

    const localResult = handleLocalCommand(value);
    if (localResult) {
      addMessage("JARVIS", localResult.text, localResult);
      status.textContent = "Ready";
      return;
    }

    if (googleConnected && useGoogleAI) {
      await askGoogleGemini(value);
      return;
    }

    const qUrl = `https://www.google.com/search?q=${encodeURIComponent(value)}`;
    addMessage(
      "JARVIS",
      language === "te-IN"
        ? "ఈ ప్రశ్నకు Google AI కనెక్ట్ చేయబడలేదు. మీరు Google లో శోధించవచ్చు లేదా “google status” అని టైప్ చేయండి."
        : "That looks like an open-ended question. Connect Google Gemini in .env for AI answers, or search Google directly:",
      { links: [{ label: `Search Google ↗`, url: qUrl }] }
    );
    status.textContent = "Ready";
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" && commandHistory.length) {
      event.preventDefault();
      commandHistoryIdx = Math.min(commandHistoryIdx + 1, commandHistory.length - 1);
      input.value = commandHistory[commandHistoryIdx];
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      commandHistoryIdx = Math.max(commandHistoryIdx - 1, -1);
      input.value = commandHistoryIdx === -1 ? "" : commandHistory[commandHistoryIdx];
    }
  });

  document.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.command;
      form.requestSubmit();
    });
  });

  voiceToggle.addEventListener("click", () => {
    voiceReplies = !voiceReplies;
    voiceToggle.textContent = "Voice replies: " + (voiceReplies ? "On" : "Off");
    voiceToggle.setAttribute("aria-pressed", String(voiceReplies));
    if (!voiceReplies && "speechSynthesis" in window) speechSynthesis.cancel();
  });

  langToggle.addEventListener("click", () => {
    language = language === "en-IN" ? "te-IN" : "en-IN";
    langToggle.textContent = language === "te-IN" ? "Language: తెలుగు" : "Language: English";
    if (recognition) recognition.lang = language;
  });

  aiToggle.addEventListener("click", () => {
    if (!googleConnected) {
      input.value = "google status";
      form.requestSubmit();
      return;
    }
    useGoogleAI = !useGoogleAI;
    updateModeUI();
  });

  clearChatBtn.addEventListener("click", () => {
    conversation.textContent = "";
    chatHistory = [];
    addMessage("JARVIS", "Conversation cleared. How can I help?");
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      status.textContent = "Listening";
      micButton.disabled = true;
    };
    recognition.onresult = (event) => {
      input.value = event.results[0][0].transcript;
      form.requestSubmit();
    };
    recognition.onerror = (event) => {
      status.textContent = "Voice unavailable";
      addMessage("JARVIS", `Voice input failed (${event.error}). You can still type commands.`);
    };
    recognition.onend = () => {
      micButton.disabled = false;
      if (status.textContent === "Listening") status.textContent = "Ready";
    };
    micButton.addEventListener("click", () => {
      try {
        recognition.lang = language;
        recognition.start();
      } catch {
        status.textContent = "Already listening";
      }
    });
    $("speech-support").textContent = "Speech input is browser-dependent; network use may apply.";
  } else {
    micButton.disabled = true;
    micButton.title = "Speech recognition is not supported in this browser";
    $("speech-support").textContent = "Speech recognition isn't supported here. Text commands still work.";
  }

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
  }
})();
