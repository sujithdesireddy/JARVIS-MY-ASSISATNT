# JARVIS architecture

This document separates implemented components from planned platform work.

## Current application

- `frontend/index.html` defines the page structure.
- `frontend/assets/css/styles.css` contains the responsive design.
- `frontend/assets/js/app.js` handles the interface, local commands, timers, language toggle, and optional browser speech.
- `frontend/assets/js/core/command-registry.js` provides dependency-free intent matching for common local commands.
- `frontend/assets/js/core/calculator.js` provides the dependency-free safe arithmetic parser.
- `frontend/assets/js/core/notes-storage.js` provides validated local notes storage, JSON import/export, and limits.
- `frontend/manifest.webmanifest` and `frontend/service-worker.js` provide PWA install metadata and static app-shell caching.
- `server.py` is the local Python HTTP server. It serves the frontend and provides `/api/status` plus an optional `/api/chat` Gemini proxy.
- `backend/` documents the intended backend module boundary. The current server remains at the repository root for compatibility with the Windows launcher.
- `tests/` contains Python backend regression tests.

## Runtime flow

1. The browser loads the PWA from the local Python server.
2. The command registry recognizes common local intents; the UI layer executes their existing behaviors. Local commands run without an AI request.
3. Notes remain in this browser's local storage under the compatible `jarvis.notes.v1` key. Import validates file size, note count, and note text, and asks before replacing existing notes.
4. If Gemini is configured and enabled, the browser sends the prompt to the local `/api/chat` endpoint. The Python server adds the secret API key and calls Google Gemini.
5. The service worker caches static application files only; it does not cache chat text or audio.

## Target architecture

Keep a shared assistant core separate from platform adapters:

- **Core:** intent parsing, conversation rules, command registry, preferences, and shared data models.
- **Windows adapter:** desktop UI, optional global shortcuts, and carefully permissioned PC integrations.
- **Android adapter:** native UI, Android intents, notifications, and Android permission handling.
- **Storage:** local-first settings and notes, with explicit export/import.
- **AI providers:** optional provider adapters behind a clear consent boundary.
- **Sync service:** a separate authenticated TLS service, only if the user enables cross-device synchronization.

Do not expose the local development server as a public sync server. Do not add unrestricted shell execution. Any future device action must use a narrow allowlist and require confirmation for consequential actions.

## Device constraints

The target Android phone is a Samsung Galaxy M01 Core running Android Go with 1 GB RAM. Prefer small dependencies, no mandatory background AI process, and measure memory, battery, startup time, and offline behavior on the actual phone. The Lenovo G50-30 also has limited memory, so Windows development tools should remain optional and lightweight.
