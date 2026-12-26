# JARVIS — Personal Assistant

A lightweight, privacy-conscious assistant foundation for Windows and Android. The current release is a local web/PWA application with optional server-side Google Gemini support. Native desktop and Android applications are future milestones, not completed features.

> **Current status:** Working PWA prototype. Local text commands, notes, calculator, timers, English/Telugu responses, optional browser speech, offline app-shell caching, and an optional local Gemini proxy are implemented. A native Android app, native Windows controls, wake-word listening, and cross-device sync are not implemented yet.

## Run on Windows

1. Install Python 3.10 or newer.
2. Download or clone this repository.
3. Double-click `run.bat`.
4. Keep the JARVIS Server terminal open and use the browser tab that opens at `http://127.0.0.1:8000`.

Or start it manually from the repository root:

```powershell
python server.py
```

## Optional Google Gemini

1. Copy `.env.example` to `.env`.
2. Add your Gemini key to `GEMINI_API_KEY` in `.env`.
3. Restart the local server.
4. Enable Google AI in the app when you want cloud answers.

The default model is `gemini-3.8-flash` (subject to availability and your AI Studio project's free-tier limits). To change it, set `GEMINI_MODEL` in `.env` and restart JARVIS.

The key is read by the Python server and is not placed in browser JavaScript. When Gemini is enabled, the message and limited recent conversation history are sent to Google. For file analysis, the selected file and your question are sent to Google only after a separate confirmation. Uploaded files are not saved by JARVIS. Important: Google states that free-tier content may be used to improve its products, so do not upload confidential or sensitive documents using a free-tier key. Basic local commands continue to work without Gemini. Never commit `.env` or share your key.

## What works now

- Responsive web interface and installable PWA shell.
- Local time/date, notes, safe arithmetic, unit conversion, and countdown timers.
- English and Telugu response modes for supported commands.
- Optional browser speech input and text-to-speech, subject to browser support.
- Optional Gemini answers through the local Python server.
- User-initiated PDF, image (JPG/PNG/WEBP), and TXT analysis through Gemini, with a per-upload confirmation and a 5 MB limit.
- Static app-shell caching for offline page loading and local commands after the first successful load.
- Separately tested, dependency-free command registry, calculator, and local notes-storage core modules.
- Validated JSON notes export/import with an explicit confirmation before existing notes are replaced.
- Request-size validation, rate limiting, Host/Origin and CSRF checks, security headers, and loopback-only server binding.

## Repository structure

```text
JARVIS-MY-ASSISATNT/
├── frontend/                 # PWA interface
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── service-worker.js
│   └── assets/
│       ├── css/styles.css
│       ├── js/app.js
│       └── js/core/             # Shared command, calculator, and notes modules
│       └── icons/jarvis.svg
├── backend/                  # Backend module boundary and future modules
│   └── README.md
├── android/                  # Native Android app plan; source not implemented yet
├── tests/                    # Python backend regression tests
├── docs/                     # Architecture, setup, testing, roadmap, change history
├── .github/workflows/        # Automated checks
├── server.py                 # Local Python backend entry point
├── run.bat                   # Windows one-click launcher
├── .env.example              # Safe environment-variable template
├── SECURITY.md
└── README.md
```

## Test the backend

```powershell
python -m compileall -q server.py tests
python -m unittest discover -s tests -v
node --test tests-js/*.test.cjs
```

GitHub Actions runs these checks on pushes and pull requests. See [Testing](docs/TESTING.md), [Architecture](docs/ARCHITECTURE.md), [Roadmap](docs/ROADMAP.md), and [Change history](docs/CHANGELOG.md).

## Important limitations

- This is not yet a native Windows desktop app or native Android app.
- There is no always-listening “Hey JARVIS” wake word.
- Browser speech recognition may send audio to a browser-vendor service; it is not guaranteed to be offline.
- Timers are page-based and are not reliable after the browser is closed or suspended.
- Notes are stored in browser local storage and are not encrypted.
- The local Python server is intentionally restricted to loopback. Do not expose it directly to a LAN or public internet.
- Cross-device sync and native PC/phone actions require a separate authenticated design and explicit permissions.

## Privacy

Microphone access is not requested on page load. Speech starts only after the user presses Speak. Gemini is optional and cloud-bound prompts are sent only when enabled. Read [SECURITY.md](SECURITY.md) before using or contributing.

## License

MIT. See [LICENSE](LICENSE).
