# Security and privacy

## Current behavior
- No analytics, advertising scripts, tracking pixels, remote AI services, or third-party JavaScript libraries.
- Notes are stored in browser local storage on this device. Clearing site data removes them.
- The app does not request microphone permission on page load. Speech recognition starts only after the user presses **Speak**.
- Browser speech recognition behavior differs by browser. Some implementations transmit audio to a browser vendor's service; do not assume speech recognition is offline or confidential.
- Text-to-speech is opt-in and runs through the browser.
- The service worker caches only static application files. It does not cache conversation text or audio.
- No automatic microphone, location, contacts, camera, or file access.

## Known limitations
- This is a web app, not a native Android service. It cannot provide reliable always-listening “Hey JARVIS” wake-word activation.
- Browser timers and notifications are not reliable when the page is closed or the operating system suspends the browser.
- Offline support covers the cached interface and local text commands. Browser speech recognition may require an internet connection.
- Local storage is not encrypted. Avoid saving passwords, financial details, or highly sensitive information.

## Safe development rules
1. Never commit API keys, passwords, tokens, private certificates, or personal data.
2. Any future cloud AI integration must be optional, clearly disclosed, and use a server-side secret; never put provider keys in browser JavaScript.
3. Ask for permission immediately before using a sensitive device capability.
4. Require a clear confirmation before any action that sends a message, changes an account, deletes data, spends money, or controls another device.
5. Validate all user input and avoid executing arbitrary code or shell commands.
6. Keep dependencies minimal and review them before adding.

## Reporting
Please open a private security advisory in GitHub for a suspected vulnerability. Do not publish secrets or exploit details in a public issue.
