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
  const fileInput = $("file-input");
  const uploadFileBtn = $("upload-file");

  const themeSelect = $("theme-select");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const THEME_KEY = "jarvis.theme.v3";
  const THEMES = ["ironman", "jarvis", "emerald", "daylight", "obsidian", "arc-reactor"];
  const THEME_COLORS = {
    ironman: "#17100f",
    jarvis: "#071725",
    emerald: "#0b1714",
    daylight: "#e9e4d7",
    obsidian: "#080c13",
    "arc-reactor": "#080d1d"
  };

  function applyTheme(skin, persist = false) {
    const nextSkin = THEMES.includes(skin) ? skin : "ironman";
    const root = document.documentElement;
    root.dataset.theme = nextSkin;
    // The theme is a complete art direction, not a light/dark variant.
    // Keep the legacy CSS mode hook fixed while each theme owns its palette.
    root.dataset.mode = "dark";
    root.style.colorScheme = nextSkin === "daylight" ? "light" : "dark";
    themeSelect.value = nextSkin;
    if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[nextSkin]);
    if (persist) {
      try { localStorage.setItem(THEME_KEY, nextSkin); } catch { /* Theme remains active for this session. */ }
    }
  }

  let savedSkin = "ironman";
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) {
      savedSkin = THEMES.includes(stored) ? stored : (JSON.parse(stored).skin || savedSkin);
    } else {
      const legacy = localStorage.getItem("jarvis.theme.v2");
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (THEMES.includes(parsed.skin)) savedSkin = parsed.skin;
      } else {
        const older = localStorage.getItem("jarvis.theme.v1");
        if (THEMES.includes(older)) savedSkin = older;
      }
    }
  } catch { /* Use Iron Man when stored preferences are unavailable. */ }
  applyTheme(savedSkin);
  themeSelect.addEventListener("change", () => applyTheme(themeSelect.value, true));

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
  let speechVoices = [];

  function refreshSpeechVoices() {
    if (!("speechSynthesis" in window)) return;
    speechVoices = window.speechSynthesis.getVoices() || [];
  }

  function preferredSpeechVoice(locale) {
    refreshSpeechVoices();
    const wanted = locale.toLowerCase();
    const matches = speechVoices.filter((voice) => (voice.lang || "").toLowerCase().replace("_", "-").startsWith(wanted.slice(0, 2)));
    if (wanted.startsWith("te")) {
      return matches.find((voice) => /^te(-|$)/i.test((voice.lang || "").replace("_", "-")))
        || matches.find((voice) => /telugu/i.test(voice.name || ""))
        || null;
    }
    return matches.find((voice) => /^en-in$/i.test((voice.lang || "").replace("_", "-")))
      || matches.find((voice) => /^en(-|$)/i.test((voice.lang || "").replace("_", "-")))
      || null;
  }

  function speakResponse(message) {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      status.textContent = "Voice output unsupported";
      $("speech-support").textContent = "This browser does not provide speech output. Text replies remain available.";
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(message));
    utterance.lang = language;
    const voice = preferredSpeechVoice(language);
    if (voice) utterance.voice = voice;
    utterance.rate = language === "te-IN" ? 0.88 : 0.96;
    utterance.pitch = 1;
    utterance.onerror = (event) => {
      status.textContent = "Voice output unavailable";
      console.warn("JARVIS speech synthesis error:", event.error);
    };
    window.speechSynthesis.speak(utterance);
  }

  if ("speechSynthesis" in window) {
    refreshSpeechVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", refreshSpeechVoices);
  }

  function updateClock() {
    const now = new Date();
    $("clock").textContent = new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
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
    uploadFileBtn.disabled = !(googleConnected && useGoogleAI);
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

    if (who === "JARVIS" && voiceReplies) speakResponse(text);
  }

  const notesStorage = (() => {
    try { return window.localStorage; }
    catch { return { getItem() { throw new Error("Storage unavailable"); }, setItem() { throw new Error("Storage unavailable"); } }; }
  })();
  const notesStore = window.JarvisNotes.createNotesStore(notesStorage);
  const getNotes = () => notesStore.getAll();

  const calculate = window.JarvisCalculator.calculate;
  const commandRegistry = window.JarvisCommandRegistry.createDefaultRegistry();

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
      timerBadge.classList.add("is-running");
      document.querySelectorAll(".timer-preset").forEach((button) => { button.disabled = true; });
      $("quick-timer-cancel").disabled = false;
      timerBadge.classList.remove("hidden");
      if (rem <= 0) {
        clearInterval(activeTimer.intervalId);
        activeTimer = null;
        timerBadge.textContent = "READY";
        timerBadge.classList.remove("is-running");
        document.querySelectorAll(".timer-preset").forEach((button) => { button.disabled = false; });
        $("quick-timer-cancel").disabled = true;
        playChime();
        addMessage("JARVIS", `Timer finished${label ? `: ${label}` : ""}.`);
      }
    };
    const intervalId = setInterval(render, 500);
    activeTimer = { intervalId, label };
    render();
  }

  function cancelTimer() {
    if (activeTimer) clearInterval(activeTimer.intervalId);
    activeTimer = null;
    timerBadge.textContent = "READY";
    timerBadge.classList.remove("is-running");
    document.querySelectorAll(".timer-preset").forEach((button) => { button.disabled = false; });
    $("quick-timer-cancel").disabled = true;
  }

  document.querySelectorAll(".timer-preset").forEach((button) => {
    button.addEventListener("click", () => {
      const seconds = Number(button.dataset.seconds);
      if (Number.isInteger(seconds) && seconds >= 30 && seconds <= 300) {
        startTimer(seconds, `${seconds} second timer`);
      }
    });
  });
  $("quick-timer-cancel").addEventListener("click", cancelTimer);

  function exportNotes() {
    const notes = getNotes();
    const blob = new Blob([notesStore.exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jarvis-notes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }


  function importNotes() {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".json,application/json";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      if (file.size > 1000000) {
        addMessage("JARVIS", "That file is too large. Choose a notes file under 1 MB.");
        return;
      }
      try {
        const result = notesStore.parseImport(await file.text());
        if (!result.ok) {
          addMessage("JARVIS", result.error);
          return;
        }
        const existingCount = getNotes().length;
        addMessage("JARVIS", "Import " + result.notes.length + " note(s) and replace the " + existingCount + " note(s) currently stored on this device?", {
          confirm: {
            yesLabel: "Replace with imported notes",
            onConfirm: () => {
              if (notesStore.replace(result.notes)) {
                addMessage("JARVIS", "Imported " + result.notes.length + " note(s).");
              } else {
                addMessage("JARVIS", "Import failed. Your existing notes have been kept.");
              }
            }
          }
        });
      } catch {
        addMessage("JARVIS", "I couldn't read that file. Please choose a valid JSON notes export.");
      }
    }, { once: true });
    picker.click();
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

    if (commandRegistry.match(c)?.id === "help") {
      return {
        text: te
          ? "నేను సమయం/తేదీ చెప్పగలను, నోట్స్ సేవ్/శోధించ/తొలగించగలను, లెక్కలు & యూనిట్ మార్పిడి చేయగలను, టైమర్ పెట్టగలను, Google శోధన లింకులు ఇవ్వగలను, మరియు Google Gemini AI ద్వారా సమాధానాలు ఇవ్వగలను."
          : "Local commands:\n• Time & date: “what time is it”, “date”\n• Notes: “save a note ...”, “show notes”, “find note ...”, “delete note 1”, “clear notes”, “export notes”, “import notes”\n• Math & Units: “calculate sqrt(144) + 2^3”, “convert 10 km to mi”\n• Timers: “set timer 5m tea”, “cancel timer”\n• Google: “google <query>”, “youtube <query>”, “maps <place>”, “open gmail”, “google status”\n\nWhen Google AI is connected, ask any natural-language question directly."
      };
    }

    if (commandRegistry.match(c)?.id === "time") {
      return {
        text: (te ? "ఇప్పుడు సమయం " : "It is ") +
          new Intl.DateTimeFormat(te ? "te-IN" : "en-IN", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: "Asia/Kolkata"
          }).format(new Date()) + "."
      };
    }

    if (commandRegistry.match(c)?.id === "date") {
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
      const noteText = noteMatch[1].trim();
      if (!notesStore.add(noteText)) {
        return { text: te ? "నోట్ సేవ్ కాలేదు. బ్రౌజర్ స్టోరేజ్ అందుబాటులో లేదేమో." : "I couldn't save that note. Device storage may be full or disabled." };
      }
      return { text: te ? `ఈ డివైస్‌లో నోట్ సేవ్ చేశాను: “${noteText}”.` : `Saved locally on this device: “${noteText}”.` };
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
            if (notesStore.removeAt(idx)) {
              addMessage("JARVIS", "Deleted note #" + (idx + 1) + ".");
            } else {
              addMessage("JARVIS", "I couldn't delete that note. Please refresh and try again.");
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
            if (notesStore.clear()) {
              addMessage("JARVIS", "All saved notes have been cleared.");
            } else {
              addMessage("JARVIS", "I could not clear notes because device storage is unavailable.");
            }
          }
        }
      };
    }

    if (/^import notes$/i.test(c)) {
      importNotes();
      return { text: te ? "దయచేసి మీ JARVIS JSON నోట్స్ ఫైల్‌ను ఎంచుకోండి." : "Choose your JARVIS notes JSON file. I will ask before replacing existing notes." };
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
      cancelTimer();
      return { text: "Timer cancelled." };
    }

    const conv = convertUnits(c);
    if (conv) return { text: conv };

    const prefixedMathMatch =
      c.match(/^(?:calculate|compute|what is)\s+(.+)\??$/i) ||
      c.match(/^(?:లెక్కించు|ఎంత)\s+(.+)\??$/i);
    // Also recognise a bare arithmetic expression, so users do not need to
    // remember a special "calculate" prefix. Restrict the character set before
    // passing it to the safe parser; ordinary questions still go to Gemini.
    const looksLikeMath = /\d/.test(c) && (
      /[+\-*\/%^×÷()]/.test(c) ||
      /\b(?:sqrt|abs|round|floor|ceil|sin|cos|tan|log|ln|pi|e)\b/i.test(c) ||
      /^\s*\d+(?:\.\d+)?\s*$/.test(c)
    );
    const bareMathMatch = !prefixedMathMatch && looksLikeMath &&
      /^[\d\s.,()+\-*\/%^×÷a-z]+$/i.test(c) ? [c, c] : null;
    const mathMatch = prefixedMathMatch || bareMathMatch;
    if (mathMatch) {
      const expression = (mathMatch[1] || "").replace(/[?.]\s*$/, "").trim();
      const result = calculate(expression);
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

    if (commandRegistry.match(c)?.id === "privacy") {
      return {
        text: te
          ? "మీ నోట్స్ ఈ బ్రౌజర్‌లోనే ఉంటాయి. ట్రాకింగ్ లేదా బ్యాక్‌గ్రౌండ్ రికార్డింగ్ లేదు. Google AI కీ సర్వర్‌లో మాత్రమే ఉంటుంది."
          : "Security & Privacy:\n• Notes stay in this browser's local storage.\n• Strict Content-Security-Policy, CSRF tokens, Host/Origin checks, and rate limiting protect the local server.\n• If Google Gemini is enabled, your API key stays on the server in .env and is never exposed to browser JavaScript.\n• Destructive actions (like deleting notes) require your explicit confirmation."
      };
    }

    if (commandRegistry.match(c)?.id === "greeting") {
      return { text: te ? "నమస్కారం! నేను సిద్ధంగా ఉన్నాను." : "Hello. I'm ready to help." };
    }

    if (commandRegistry.match(c)?.id === "stop-speaking") {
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
    if (recognition) {
      recognition.lang = language;
    }
    const languageNotice = language === "te-IN"
      ? "తెలుగు ఎంపికైంది. Voice replies will use an installed Telugu voice when your browser provides one. Telugu speech recognition depends on Chrome's speech service and an internet connection; if it is unavailable, you can still type in Telugu."
      : "English (India) selected.";
    addMessage("JARVIS", languageNotice);
  });

  aiToggle.addEventListener("click", () => {
    if (!googleConnected) {
      input.value = "google status";
      form.requestSubmit();
      return;
    }
    useGoogleAI = !useGoogleAI;
    updateModeUI();
    uploadFileBtn.disabled = !(googleConnected && useGoogleAI);
  });


  uploadFileBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      addMessage("JARVIS", "Choose a PDF, JPG, PNG, WEBP, or TXT file up to 5 MB.");
      return;
    }
    if (!googleConnected || !useGoogleAI) {
      addMessage("JARVIS", "Enable Google AI first to analyse files.");
      return;
    }
    const question = window.prompt("What should I analyse in this file?", "Summarise it and explain the important points.");
    if (question === null) return;
    if (!window.confirm("Privacy notice: this file and your question will be sent to Google Gemini. Continue?")) return;
    status.textContent = "Reading file";
    uploadFileBtn.disabled = true;
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read this file."));
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.readAsDataURL(file);
      });
      addMessage("YOU", "Analyse file: " + file.name);
      status.textContent = "Analysing file";
      const response = await fetch("/api/analyze-file", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ filename: file.name, mimeType: file.type, data: dataUrl, prompt: question, language })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "File analysis failed.");
      addMessage("JARVIS", result.reply);
    } catch (error) {
      addMessage("JARVIS", error.message || "File analysis failed.");
    } finally {
      status.textContent = "Ready";
      uploadFileBtn.disabled = !(googleConnected && useGoogleAI);
    }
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
      const reason = event.error === "language-not-supported"
        ? (language === "te-IN" ? "This browser's speech service does not support Telugu recognition." : "This browser does not support the selected recognition language.")
        : event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission or the browser speech service was blocked."
          : event.error === "network"
            ? "The browser speech service could not connect. Check your internet connection."
            : event.error === "no-speech"
              ? "I did not hear speech. Please try again in a quieter place."
              : `Speech input failed (${event.error}).`;
      addMessage("JARVIS", reason + " You can still type, including in Telugu.");
    };
    recognition.onend = () => {
      micButton.disabled = false;
      if (status.textContent === "Listening") status.textContent = "Ready";
    };
    micButton.addEventListener("click", () => {
      try {
        recognition.lang = language;
        recognition.start();
      } catch (error) {
        status.textContent = "Voice unavailable";
        addMessage("JARVIS", error?.message || "The microphone is already active. Wait a moment and try again.");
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
