# Security and privacy

## Current data flows

- The browser UI and local commands run on the user's device.
- Notes are stored in browser local storage on that device. They are not encrypted; do not save passwords, financial details, or highly sensitive information.
- The service worker caches static application files only. It does not cache conversation text or audio.
- The microphone is not requested on page load. Browser speech recognition starts only after the user presses Speak. Depending on the browser, recognition audio may be processed by a browser-vendor service.
- Text-to-speech is opt-in and uses the browser's speech engine.
- Google Gemini is optional. If configured and enabled, the user's prompt and limited recent conversation history are sent to Google's API through the local Python server. The API key remains in the server-side `.env` file and is not embedded in frontend JavaScript.
- No analytics, advertising scripts, tracking pixels, or third-party JavaScript libraries are included.

## Local server protections

- The server binds to `127.0.0.1` by default and rejects non-loopback `JARVIS_HOST` values.
- Requests are checked against allowed Host and Origin/Referer values.
- The chat endpoint requires a same-origin CSRF token.
- Request bodies and message lengths are bounded.
- A per-client rate limit is applied to the chat endpoint.
- Responses include Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy headers.
- The API key is loaded from `.env`; `.env` is ignored by Git.

These controls reduce risk for a local development app. They are not a substitute for production authentication, TLS, account isolation, audit logging, or a security review. Do not change the server to listen on `0.0.0.0` or expose it through port forwarding.

## Current limitations

- This is a PWA, not a native Android service. It cannot provide reliable always-listening wake-word activation.
- Browser timers and notifications are not reliable when the page is closed or the operating system suspends the browser.
- Offline support covers the cached interface and local text commands. Speech recognition and Gemini may require internet access.
- Local storage is not encrypted and does not sync between devices.
- No automatic microphone, location, contacts, camera, or file access is implemented.

## Safe development rules

1. Never commit API keys, passwords, tokens, private certificates, or personal data.
2. Keep provider API keys on a trusted server; never put them in browser JavaScript or an Android APK.
3. Clearly disclose what data leaves the device before enabling cloud features.
4. Ask for permission immediately before using a sensitive device capability.
5. Require explicit confirmation before sending messages, changing accounts, deleting data, spending money, or controlling another device.
6. Validate all user input. Never execute arbitrary user-provided shell commands or code.
7. Keep dependencies minimal and review them before adding.
8. Add automated tests and device acceptance tests for security-sensitive changes.

## Reporting

Please open a private security advisory in GitHub for a suspected vulnerability. Do not publish secrets or exploit details in a public issue.
