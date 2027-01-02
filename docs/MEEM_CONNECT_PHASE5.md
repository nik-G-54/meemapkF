# Phase 5 — local engineering release candidate
Four incremental checkpoints, each based on the previous one; main and Phase 4D remain unchanged. Demo data and sessions reset at backend restart. The app is not certified production-ready.

| Milestone | Implemented | Verification boundary |
|---|---|---|
| 5A | Expo SQLite WAL text drafts/outbox (native); NetInfo + focus/online managers; UUID replay, bounded retry and group conflict protection | Node SQLite persistence and API tests; real Android offline/kill/relaunch pending; web memory only |
| 5B | Jest Expo, React Native Testing Library, accessibility/feedback checks, Maestro YAML, synthetic benchmark | Jest tests executed; Maestro requires installed preview app + CLI/emulator; native FPS/startup not measured |
| 5C | 15-minute access JWT, 7-day absolute rotating refresh token, revocation, previous-token reuse invalidates session, SecureStore, single-flight refresh, Zod login/session/feed/replay validation, bounded mutation limiter, CORS allowlist | HTTP tests and session/schema tests executed; live MongoDB, actual HTTPS deployment and threat assessment pending |
| 5D | Error boundary, local redacted diagnostic counters, optional backend aggregate request logging, CI workflow, EAS APK/AAB profiles, release endpoint guard, version/runtime policy | Local checks and export; cloud CI execution/signing and EAS linking, OTA and hosted crash reporting pending |

## Engineering evidence
- 1,000 synthetic records, 30 local loopback HTTP feed requests: p50 3.67 ms, p95 8.05 ms, mean JSON response 5,328 bytes. Memory-store microbenchmark; no production latency, real device FPS or MongoDB performance claim.
- Feed FlashList, pagination, query scopes, cancellation; video lazy-mounted with bounded single-player playback and app lifecycle. SecureStore tokens, private routes, no disk cache for received media.
- Drafts are own text only, unencrypted SQLite inside the OS sandbox; no persistent received private feed/media. Web queue and session are in memory only. Logout hides another user's drafts; local entries remain to recover after re-login. Offline sign-out cannot guarantee immediate server-side revocation.
- Refresh rotates atomically; a lost/ambiguous refresh response may require re-login rather than accepting reuse. Old 4D tokens are intentionally invalid on 5C/D; sign in again after updating. In-process limits are not distributed.
- Local diagnostics have allowlisted aggregate counters (render, HTTP 5xx, network failure, outbox retry), no user IDs, tokens, captions, URLs, binary payload or event upload. Hosted Sentry/Crashlytics integration is **not** configured, not a claim of remote monitoring.

## Run and test
Both repos: git fetch origin; git switch interview/meem-connect-phase-5d; npm ci. Backend npm run demo. Frontend npx expo start --lan --clear. If needed use existing LAN .env with /api/connect. Node 24 recommended.
- npm run typecheck; npm run lint; npm run test:editor; npm run test:ui; npx expo export --platform android; npx expo export --platform web.
- Backend: node --test --test-concurrency=1 (FFmpeg required; sequential avoids resource contention). Conditional localhost Mongo test: docker compose up -d mongo; CONNECT_TEST_MONGO_URI=mongodb://127.0.0.1:27017/ node --test test/mongo-integration.test.js. Uses random isolated DB and removes only that DB. Do not target production credentials.
- Optional Maestro: after installing preview app com.meemconnect.app configured for a reachable isolated demo server, run maestro test .maestro/demo-login-create.yaml. Not tested in this environment.

## Device acceptance (required)
1. Sign in; Create -> save text draft and restore it. Toggle airplane mode while connected, queue a text update, kill/reopen Expo Go.
2. Confirm your queued update survives; no received private feed/reel media accessible while offline. Reconnect to the **same running** demo server; queued post appears exactly once and queue clears.
3. Switch between Aarav, Riya and outsider; drafts and scoped feed stay separated. Sign out and back in. Stop server, check recoverable errors, restart/sign in again (demo reset).
4. Verify comment/like, video cover and duration, protected video/reel playback, Studio gesture and photo-to-video. Check wrong password, upload error, app background/foreground.
5. Keep app open 15+ minutes with live server; confirm token renews with no repeated login and feed still works. After logout server should reject the old token (tested automatically). Report any issue before release.

## EAS and release
Keep Expo Go for interview. EAS build requires Expo account/project ownership, HTTPS staging API, proper credentials and a linked project. Configure EXPO_PUBLIC_API_URL in preview/production environments (public build-time variable, never secrets); no live API or credentials in repo.
- npx eas-cli init (link a user-owned project only); npx eas-cli build --platform android --profile preview -> signed APK, after configuring valid HTTPS staging endpoint. Production profile is AAB. These commands were not executed.
- OTA is not enabled: link project, install SDK-compatible expo-updates, configure update URL, runtimeVersion and channels through EAS Update, test preview first; rebuild when native dependencies change. Runtime policy is appVersion.
- After selecting a monitoring account, add compatible @sentry/react-native or preferred SDK in a separate release with consent/privacy approval, beforeSend allowlist, PII/breadcrumb disabling, and test synthetic crash. No secrets or DSN committed, no real events sent.
- Before real users: explicit privacy/security review, Mongo replica/backup and encryption, private durable media with orphan reconciliation/quota, distributed rate limiting/job queue, HTTPS proxy with direct port blocked, malware inspection, production onboarding and revocation, observability and real device performance measurement.

## Verified final checkpoint (2027-01-02)
- Backend full serial suite: 83 passed, zero failed, one explicitly skipped live-Mongo integration (84 total).
- Frontend: 14 Node model tests, 8 Jest tests, TypeScript and ESLint passed.
- Android Hermes and web exports succeeded. Actual browser: synthetic Studio artwork -> private 720×1280 MP4 playback, and offline text queue -> reconnect -> one visible post passed. Browser network emulation toggled navigator.onLine and dispatched link events; this is not an Android device test.
- GitHub API CI first workflow run succeeded for backend. Mobile CI ran against the checkpoint; inspect Actions for latest status.
