# JARVIS change history

This file summarizes meaningful project milestones. The Git commit history remains the
authoritative, complete record of who changed what and when.

## Original project baseline

The first version was a single-device browser assistant prototype. Its core was a static
HTML/CSS/JavaScript interface with local text commands, browser storage for notes, a
restricted calculator, and optional browser speech features.

## Existing improvements before the current foundation work

- Added a local Python HTTP server and an optional server-side Google Gemini integration.
- Added request-size limits, rate limiting, Host/Origin checks, CSRF validation, and
  browser security headers.
- Added a Windows launcher (run.bat) and setup documentation.
- Fixed Gemini chat-history handling so the current user message is sent once rather
  than duplicated in the history payload.

## Current foundation work

- Restricted the Python server to loopback hostnames and validated the configured port,
  preventing accidental exposure by setting JARVIS_HOST=0.0.0.0.
- Added lightweight Python regression tests for environment loading, rate limiting,
  and safe server configuration.
- Added GitHub Actions checks to compile Python files and run the regression tests.
- Updated project documentation to distinguish implemented features from planned work.

## How to inspect changes

Use GitHub's Commits tab to review the complete history, or compare the current branch
with main to inspect the changes in this development phase. Commit messages use
short prefixes such as security:, test:, ci:, and docs:.
