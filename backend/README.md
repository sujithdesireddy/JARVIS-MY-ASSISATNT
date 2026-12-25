# Backend boundary

The current Python backend entry point is ../server.py. It is intentionally kept at
the repository root so existing Windows launch instructions and local setups continue
to work without breaking.

The backend currently:
- serves only the static files in frontend/;
- exposes a small status endpoint;
- optionally proxies chat requests to Google Gemini using a key stored in the root .env;
- applies request validation, CSRF/origin/host checks, response security headers,
  and rate limiting.

This folder is the reserved home for future backend modules (configuration, API routes,
providers, and storage adapters). Move code here only as part of a tested refactor, and
keep server.py as a compatibility launcher until the new layout has been verified.

The server is local-only by design. Do not expose it directly to a LAN or the public
internet. A future cross-device sync service must be a separate authenticated,
TLS-protected design with explicit user consent.
