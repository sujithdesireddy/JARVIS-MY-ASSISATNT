# JARVIS — Personal Assistant

A lightweight, privacy-conscious assistant project for the web, designed as a stepping stone toward a capable English + Telugu Android assistant.

> **Status:** Early prototype. The current repository contains a static PWA foundation, local text commands, local notes, a safe arithmetic parser, and optional browser speech features.

## Vision

Build a useful personal assistant that respects the user's device, data, and permissions. The long-term target is an offline-first assistant for Android Go devices, with voice and text interaction in English and Telugu.

## What works now

- Responsive dashboard designed for mobile and desktop.
- Installable Progressive Web App (PWA) with a small offline app shell.
- Local time and date.
- Text commands for help, time, date, privacy, notes, and basic arithmetic.
- Notes stored in the browser's local storage on the current device.
- English and Telugu command phrases and response language toggle.
- Optional browser speech input, started only when the user presses **Speak**.
- Optional browser text-to-speech replies.
- No analytics, tracking, third-party JavaScript libraries, or cloud AI calls.

## Important limitations

- This PWA does **not** implement a real always-listening “Hey JARVIS” wake word.
- Browser speech recognition support varies. Some browsers send audio to a vendor's recognition service, so speech recognition is not guaranteed offline.
- Offline mode supports the cached interface and local text commands; it does not provide offline speech-to-text.
- A browser PWA cannot reliably run background alarms or reminders after it is closed or suspended.
- Local browser storage is not encrypted. Do not save passwords or sensitive personal data.
- The target Samsung Galaxy M01 Core (Android Go, 1 GB RAM) is resource-constrained. Native/offline speech models must be evaluated on-device before being selected.

## Run locally

1. Clone the repository.
2. Open the folder in VS Code.
3. For PWA and microphone testing, serve it from `localhost` (for example, with the VS Code Live Server extension or `python -m http.server 8000`).
4. Open `http://localhost:8000` in a modern browser.
5. Use the language button to switch between English and Telugu. Press **Speak** to test browser speech recognition where supported.

Opening `index.html` directly with a `file://` URL may disable service workers and microphone features.

## Project structure

```text
JARVIS-MY-ASSISATNT/
├── index.html
├── manifest.webmanifest
├── service-worker.js
├── assets/
│   ├── css/styles.css
│   ├── js/app.js
│   └── icons/jarvis.svg
├── README.md
├── SECURITY.md
└── LICENSE
```

## Safety and privacy

- Microphone access is never requested on page load.
- Voice recognition begins only after an explicit button press.
- The app does not access location, contacts, camera, files, or other device data.
- Notes stay in browser local storage.
- The service worker caches only static app files, not conversation text or audio.
- The calculator uses a restricted arithmetic parser; it does not execute arbitrary user-provided code.
- No API keys or credentials are required.

Read [SECURITY.md](SECURITY.md) before contributing.

## Roadmap

1. Test the PWA on desktop and Android browsers; fix compatibility issues.
2. Add a small, explicit preferences panel and user-controlled local data export/clear flow.
3. Evaluate a native Android companion for reliable offline speech recognition, Telugu/English speech, and Android intents.
4. Evaluate wake-word support only after measuring battery and memory use on the target phone.
5. Add optional AI integration only as a separately disclosed feature, with server-side secrets and a clear data policy.

## Design rule

Prefer reliable, transparent features over impressive-looking promises. Never describe a capability as offline, private, or always-on unless it has been tested under those exact conditions.

## License

MIT. See [LICENSE](LICENSE).
