# JARVIS architecture

This document describes the code that exists today and the intended boundaries for future work.

## Current application

The current app is a static Progressive Web App (PWA).

- `frontend/index.html` defines the page structure and connects the CSS and JavaScript.
- `frontend/assets/css/styles.css` contains layout, colors, typography, and responsive styling.
- `frontend/assets/js/app.js` contains the browser-side command handling, clock, notes, calculator, language toggle, and optional speech features.
- `frontend/manifest.webmanifest` describes the installable PWA.
- `frontend/service-worker.js` caches the static app shell for offline page loading.
- `frontend/assets/icons/` contains app icons.

## Runtime flow

1. The browser loads `index.html`.
2. The page loads the stylesheet and application script.
3. The script wires up the command form and buttons.
4. Text commands are handled locally in the browser.
5. Notes are stored in browser local storage on the current device.
6. The service worker caches static files; it does not cache conversation text or audio.

## Planned boundaries

As the project grows, keep responsibilities separate:

- **Interface:** screens, accessible controls, and presentation.
- **Assistant core:** command parsing, intent routing, and responses.
- **Storage:** local notes, settings, and user-controlled export/import.
- **Speech:** speech-to-text and text-to-speech adapters.
- **Android integration:** native permissions, intents, notifications, and device APIs.

Do not move all future logic into one large JavaScript file. Extract modules when a feature is added and tested.

## Device and privacy constraints

The target device is a Samsung Galaxy M01 Core running Android Go with 1 GB RAM. Prefer small dependencies and measure memory, battery, and startup time on the actual device. Do not describe browser speech recognition as offline unless verified for the chosen browser and device.
