# JARVIS roadmap

Checkboxes describe implementation status, not aspirations. A feature is not marked complete until code and the relevant tests or device checks exist.

## Phase 1 — Reliable local foundation
- [x] Responsive PWA and installable app shell.
- [x] Local time/date, text commands, notes, safe arithmetic, unit conversion, and timers.
- [x] English and Telugu modes for supported commands.
- [x] User-initiated browser speech input and optional speech output.
- [x] Optional Gemini proxy with server-side API key handling.
- [x] Local server request validation, CSRF/origin/host checks, rate limiting, and security headers.
- [x] Loopback-only server binding and Python regression tests.
- [x] GitHub Actions checks for Python compilation and regression tests.
- [ ] Complete browser/device smoke tests and accessibility review.
- [x] Add validated local notes storage, size/count limits, JSON export/import, and explicit replacement confirmation.

## Phase 2 — Shared assistant core
- [x] Extract the safe calculator into a dependency-free shared core module with automated regression tests.
- [x] Extract a tested local notes storage module from the browser UI.
- [ ] Split the remaining browser script into tested command, speech, and UI modules.
- [ ] Add persistent conversation history with user-controlled clear/export.
- [x] Add a tested command registry for common local intents; existing side-effecting commands remain explicit and confirmation-gated.
- [ ] Extend the registry across notes, timers, navigation, and permission-gated platform actions.
- [x] Add automated tests for command recognition and registry validation.
- [ ] Add broader UI and end-to-end command behavior tests.

## Phase 3 — Windows desktop companion
- [ ] Choose a lightweight desktop wrapper only after validating memory use on the target PC.
- [ ] Add explicit, allowlisted PC actions; never expose arbitrary shell execution.
- [ ] Add startup, update, and permission flows.

## Phase 4 — Native Android companion
- [ ] Build a minimal native Android app compatible with the target Android Go device.
- [ ] Test English and Telugu on-device speech recognition options.
- [ ] Add Android intents and notifications only with clear permission and confirmation.
- [ ] Measure APK size, memory, battery, and background behavior on the actual phone.

## Phase 5 — Secure cross-device experience
- [ ] Design account/device authentication and TLS before implementing sync.
- [ ] Encrypt sensitive synced data and provide user-controlled export/delete.
- [ ] Keep local commands usable when offline or when sync is unavailable.

## Phase 6 — Voice activation
- [ ] Evaluate wake-word options only after the native apps are stable.
- [ ] Do not use continuous microphone access without explicit opt-in and visible status.
- [ ] Measure battery and memory impact; provide a clear off switch.

## Non-negotiable constraints
- Basic commands should remain free and usable without cloud AI.
- No silent/background microphone recording.
- No root or custom ROM requirement.
- No API keys embedded in frontend or mobile app code.
- No feature is described as offline or complete until verified on the target device.
