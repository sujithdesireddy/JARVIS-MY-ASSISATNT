# JARVIS — Personal Assistant

A lightweight, privacy-conscious assistant project and a stepping stone toward a capable English + Telugu Android assistant.

> **Current status:** Early PWA prototype. The app supports local text commands, local notes, a safe arithmetic parser, and optional browser speech features. It is not yet a full offline voice assistant.

## Open the app

- **Run locally:** Follow [the development guide](docs/DEVELOPMENT.md).
- The application files are in `frontend/`. The root `index.html` redirects visitors to the app.

## Repository map

```text
JARVIS-MY-ASSISATNT/
│
├── frontend/                 # The working web/PWA application
│   ├── index.html            # Main screen and page structure
│   ├── manifest.webmanifest  # PWA install settings and app metadata
│   ├── service-worker.js     # Caches static files for offline page loading
│   └── assets/
│       ├── css/
│       │   └── styles.css    # Colors, layout, and responsive design
│       ├── js/
│       │   └── app.js        # Commands, notes, calculator, language, speech
│       └── icons/
│           └── jarvis.svg    # App icon
│
├── android/                  # Reserved for a future native Android app
│   └── README.md             # Android plans and device constraints
│
├── docs/                     # Project guides and technical notes
│   ├── ARCHITECTURE.md       # How the current app is structured
│   ├── DEVELOPMENT.md        # How to run, edit, and test the project
│   └── ROADMAP.md            # Planned features and milestones
│
├── index.html                # Repository entry; redirects to frontend/
├── service-worker.js         # One-time migration for older root-level PWA cache
├── manifest.webmanifest      # Compatibility manifest for older installs
├── README.md                 # Project overview and folder guide
├── SECURITY.md               # Privacy and secure-development rules
├── LICENSE                   # MIT license
└── .gitignore                # Files Git should not commit
```

## What works now

- Responsive dashboard for desktop and mobile.
- Installable PWA shell.
- Local time and date.
- Text commands for help, time, date, privacy, notes, and basic arithmetic.
- Notes stored in this browser's local storage on this device.
- English and Telugu command phrases and response-language toggle.
- Optional browser speech input, started only when the user presses **Speak**.
- Optional browser text-to-speech replies.
- No analytics, tracking scripts, third-party JavaScript libraries, or cloud AI calls.

## Important limitations

- No always-listening “Hey JARVIS” wake word.
- Browser speech recognition varies by browser; some implementations send audio to a vendor service and are not guaranteed offline.
- Offline support currently covers the cached interface and local text commands, not offline speech-to-text.
- A PWA cannot reliably run alarms or reminders after it is closed or suspended.
- Local storage is not encrypted. Do not save passwords or sensitive personal information.
- No native Android app or device-control features have been implemented yet.

## Project direction

The long-term goal is an offline-first assistant for the target Samsung Galaxy M01 Core (Android Go, 1 GB RAM), with English and Telugu voice/text interaction. See [the roadmap](docs/ROADMAP.md) and [architecture notes](docs/ARCHITECTURE.md).

## Privacy and safety

- Microphone access is never requested on page load.
- Speech recognition begins only after an explicit button press.
- The app does not access location, contacts, camera, or files.
- Notes stay in browser local storage.
- The service worker caches static app files, not conversation text or audio.
- The calculator uses a restricted arithmetic parser; it does not execute arbitrary user-provided code.
- No API keys or credentials are required.

Read [SECURITY.md](SECURITY.md) before contributing.

## License

MIT. See [LICENSE](LICENSE).
