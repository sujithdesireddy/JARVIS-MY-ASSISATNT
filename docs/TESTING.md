# Testing JARVIS

## Automated checks

From the repository root with Python 3.10 or newer:

```powershell
python -m compileall -q server.py tests
python -m unittest discover -s tests -v
node --test tests-js/*.test.cjs
```

The tests currently cover:
- .env loading without overriding environment variables already supplied by the OS;
- request rate limiting;
- safe loopback-only server configuration.

The Node.js tests cover calculator precedence, functions, malformed input, non-finite results,
whitespace-separated numeric tokens, oversized input, and attempts to pass JavaScript code.
They also cover notes storage compatibility, validation limits, corrupted storage, import validation,
and storage failures.

GitHub Actions runs the same checks on pushes to main and feature branches,
and on pull requests targeting main.

## Manual smoke test

1. Copy .env.example to .env only if you want Gemini; leave the key blank for local mode.
2. Start JARVIS with run.bat on Windows or python server.py.
3. Open http://127.0.0.1:8000.
4. Try help, what time is it, save a note test, show notes,
   calculate sqrt(144) + 2^3, and set timer 5s test.
5. If Gemini is configured, check google status and ask a normal question.
6. Try `export notes`, then `import notes` and choose the exported JSON file. Confirm replacement only when prompted.
7. Check the browser console and confirm the app still works after reloading.
7. Test speech separately in a supported browser. Speech recognition may use a
   browser-vendor service and must not be assumed to be offline.

## Device acceptance tests

Before calling a release ready, also test:
- Windows desktop: launch, stop, restart, keyboard-only use, microphone permission,
  voice output, and sleep/resume behavior.
- Android: installability, narrow-screen layout, touch targets, microphone permission,
  battery use, and behavior on the actual Android Go phone.
- Offline: cached interface and local commands after a successful first load.
- Privacy: no microphone prompt on page load; no API key in frontend files or Git history.

A passing automated test suite does not replace testing on physical devices.
