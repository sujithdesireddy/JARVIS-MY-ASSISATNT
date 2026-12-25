# Development guide

## Requirements

- A modern browser.
- Python 3 for the simplest local static server, or VS Code with a local server extension.
- Git is recommended for version control.

No package installation or build step is required for the current PWA.

## Run locally

**Windows (easy):** double-click `run.bat`. It starts the local server in a separate terminal and opens JARVIS in your browser. Keep the server terminal open while using the app.

**Any platform:** from the repository root, run:

```powershell
python server.py
```

Open:

```
http://localhost:8000
```

To enable optional Google Gemini AI responses, copy `.env.example` to `.env`, set `GEMINI_API_KEY`, and restart `python server.py`. Never commit `.env`.

Use `Ctrl + C` in the terminal to stop the server.

## Where to make changes

| Task | File or folder |
|---|---|
| Change page content or controls | `frontend/index.html` |
| Change design and responsive layout | `frontend/assets/css/styles.css` |
| Change commands and assistant behavior | `frontend/assets/js/app.js` |
| Change app icon | `frontend/assets/icons/` |
| Change install/PWA metadata | `frontend/manifest.webmanifest` |
| Change offline caching | `frontend/service-worker.js` |
| Update project documentation | `docs/` |
| Plan native Android work | `android/` |

## Safe change workflow

1. Pull the latest `main` branch before editing.
2. Make one focused change at a time.
3. Test the page at `http://localhost:8000`.
4. Check browser developer tools for errors.
5. Test offline behavior after the service worker has installed.
6. Commit with a clear message describing the change.

## Important testing note

Microphone access and service workers should be tested on localhost or HTTPS. Opening the HTML file directly with a `file://` URL is not a reliable test environment.
