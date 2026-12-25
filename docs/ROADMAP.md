# JARVIS roadmap

This is a planning document, not a claim that these features are already implemented.

## Phase 1 — Stable PWA foundation
- [x] Responsive dashboard and installable PWA shell.
- [x] Local clock and date.
- [x] Basic text commands, notes, and safe arithmetic.
- [x] English and Telugu interface responses for supported commands.
- [x] Optional, user-initiated browser speech features.
- [ ] Test on desktop and the target Android phone.
- [ ] Add user-controlled notes export and clear controls.

## Phase 2 — Better local assistant
- [ ] Split command handling into small modules.
- [ ] Add editable preferences and command help.
- [ ] Add robust local storage validation and migration.
- [ ] Add tests for command parsing and calculator edge cases.

## Phase 3 — Native Android companion
- [ ] Evaluate a minimal Android app that can run on Android Go.
- [ ] Test offline English and Telugu speech recognition on-device.
- [ ] Add Android intents only with clear user permission and confirmation.
- [ ] Evaluate notifications and reminders with battery impact measured.
- [ ] Investigate wake-word activation only after memory and battery tests.

## Phase 4 — Optional intelligence
- [ ] Consider optional AI connectivity as a separate feature.
- [ ] Keep the core commands usable without internet.
- [ ] Never place API keys in frontend code.
- [ ] Explain what data leaves the device before enabling any cloud feature.

## Non-negotiable constraints
- No paid service is required for the basic assistant.
- No silent/background microphone recording.
- No custom ROM or root requirement.
- Do not claim a feature works offline until it has been tested offline.
