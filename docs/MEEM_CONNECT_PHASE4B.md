# Phase 4B — Private Reels (January 2, 2027)

## Scope
- Dedicated Reels tab, distinct from the regular Home feed. Shared Create composer offers Reel, MP4 gallery selection, automatic/custom cover, duration, progress and audience selection. A new reel is opened at the top after publish.
- Reel is a validated post type in the existing content model. Existing video posts stay in Home. No separate tenants/roles or duplicated authorization logic.
- Server-owned FFprobe duration bounds default to 3–60 seconds; optional environment bounds must be whole seconds within 1–60. Reject actual out-of-range duration with 422 before FFmpeg poster extraction. The existing 10 MiB video limit remains. Portrait recommended; landscape is letterboxed, not cropped.
- Original video, cover, preview metadata, direct IDs, HEAD/ranges, reactions and comments use existing protected endpoints. Feed kind and current organization/cohort/team scope applied before pagination. Mongo adds type-aware indexes; actual persistent integration remains pending.
- Expo Router, FlatList, TanStack Query, Expo Video, Expo Image and existing SecureStore/Zustand session scopes. Page index uses an 80% viewport threshold. Only the current/focused/foreground verified page mounts a player; neighboring cards use protected covers. Refetch membership/visibility on reentry, refresh and foreground. Each mounted native player is released on unmount; web aborts and revokes one ephemeral Blob URL. All private query keys include account/workspace/session epoch; switching clears them.
- Meaningful segments and accessibility labels for pause/play, mute, create, next/previous, likes, comments and refresh. The navigator-derived viewport fallback prevents a blank page on remounted tabs that miss their first measurement.
- No music added. Demo starts with no reels: publish owned/authorized clip(s) to demonstrate the workflow. Existing GIF photo editor remains Phase 4A; Studio-to-real-MP4 rendering is Phase 4D.

## Run
Switch both repos to `interview/meem-connect-phase-4b`. Keep the existing local LAN API URL and optional GIPHY beta key. `npm ci` only if dependencies have not already been installed. Start backend with `npm run demo`, frontend with `npx expo start --lan --clear`. Restart both prior servers; demo restarts clear temporary fictional data and invalidate prior demo tokens.

Check from laptop:
```bash
curl http://localhost:5000/api/connect/info
```
Expect `phase:4`, `previewRevision:2`, `reelsRevision:1`, `reelLimits:{"minMs":3000,"maxMs":60000}` unless intentionally configured.

## Automated evidence
- Backend: 73/73 Node tests including real FFmpeg/ffprobe, short/long duration rejection, protected HEAD and byte ranges, same-team/cohort/organization visibility, cross-tenant isolation, direct media/like/comment guards, authorization recheck during processing, server-side pagination and Mongo schema/index checks. No live Mongo integration.
- Frontend: 12/12 pure model/media/provider/visibility tests; typecheck and ESLint clean. Android Hermes bundle and web export verified during implementation.
- Browser regression: PASS on real Chromium. `scripts/phase4b_browser_smoke.py`. Uses isolated fictional demo only, Chromium/Playwright installed separately from the app, two generated silent clips, actual HTTP uploads, real video playback, browser viewport scrolling and next/previous navigation, mute/pause, comment, account switching and no reel contamination of Home. Actual [browser screenshot](screenshots/phase4b-reel-web.png) shows an original synthetic test clip, not a real event or physical Android device. The Phase 4A browser regression also passed again (size/undo, actual pointer drag, built-in/imported GIF, mocked online search, automatic/custom cover, upload retry, private video playback/seek and recovery).
- Reproduce: serve web export with SPA fallback on loopback, start demo backend, set `MEEM_CONNECT_WEB_URL`, optional `CHROMIUM_PATH`, then `python scripts/phase4b_browser_smoke.py`. Uses local FFmpeg to create test fixtures; no production traffic. Do not commit test videos, real keys or real content.

## Android Expo Go exit checklist (manual)
1. Open Reels; verify empty state and Create a reel. Sign in as Aarav. Choose Development team and publish a 4–15 second owned MP4 under 10 MiB. Check poster/duration, playback, default mute, like/comment.
2. Publish another reel to Entire organization. Swipe up/down; verify only visible reel plays and neighbors don't autoplay. Tap pause/play, mute/unmute and next/previous.
3. Navigate to comments, Home and Profile, background the app and return. Confirm no background audio/playback; return refetches access and resumes only active clip.
4. Dev (Development, different cohort) sees the team reel. Riya (Design, same cohort) sees organization reel but not the team reel. Sam (other organization) sees neither BDCOE reel. Direct ID/cover/range denial is covered by automated tests.
5. Upload a <3s or >60s clip (under 10 MiB) and verify actionable rejection; draft is retained. Test regular video post in Home; check Phase 4A emoji size, GIF tab, automatic poster, duration.
6. Test a slow or disconnected backend, explicit retry and session reentry. Never expose the demo LAN server to the internet.

## Boundaries
No new native dependency, paid service, APK, production deploy or production performance benchmark. Private videos are still capped in-memory; disk-streaming/quota/durable cleanup is Phase 4C, silent short MP4 composition from Studio artwork is 4D. Native Android swiping/background behavior, physical photo/GIF gestures and live GIPHY (requires own beta key) are device tests, not inferred from an export.
