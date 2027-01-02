# Phase 4D — interview-ready Studio reels

## What's new
- Previous 4C improvements included: larger native media upload, private disk-backed storage and range streaming.
- Create → Reel → Create reel with Studio; add original photo, emoji, drawing, text, shapes or GIF frame; review the 9:16 artwork; choose duration (3/5/8/10/15s within configured policy) and still/slow zoom/pan; select the organization, cohort or team; publish explicitly.
- Backend generates actual silent H.264 MP4 (720×1280, 24fps) via bounded FFmpeg processing, validates duration, produces JPEG poster and uses the same private reel model, authorized playback and access checks. No audio is added. No new native dependency; html2canvas-pro is browser-only for artwork capture.
- One bounded render+publish request, not a durable background job queue. Connection loss cancels in-progress FFmpeg render where possible. Failed request retains the draft; a response lost after commit can still mean a reel was published, so check feed before retrying. GIFs animate in the editor but flatten to one frame at export; independent animated overlays, video timeline editor, resumable uploads, cloud object storage, and distributed queues are future work.

## Evidence
- Backend: 79/79 tests, including actual H.264 portrait encoding for all motion choices, authorized media ranges, denied cross-team access, and membership revocation after rendering.
- Frontend: 12/12 model tests; TypeScript and ESLint passed; Expo Android bundle and web export verified. Real Chromium browser integration (scripts/phase4d_browser_smoke.py): create artwork → select audience/duration/motion → render on actual backend → play 720×1280 private MP4.
- Physical Android Expo Go testing and live Mongo integration are pending; persistent private storage requires a dedicated volume, quota management, backup and reconciliation.

## Run
Switch both projects to interview/meem-connect-phase-4d. Backend: npm ci (if needed), npm run demo. Frontend: npm ci (web dependency changed), npx expo start --lan --clear. Keep your existing LAN API URL, do not expose demo publicly. A restart resets demo data/session. API /info should report mediaRevision:1 and studioRevision:1.
## Manual exit check
1. Create a regular video >10 MiB (≤50 MiB) and a short reel >10 MiB (≤20 MiB); verify cover, duration, playback, seek.
2. Create → Reel → Create reel with Studio; add photo and emoji/text, choose 5s and zoom, select team, publish. Verify real reel and 0:05 duration.
3. Test another motion/duration. Verify pause, mute, navigation and upload error/retry.
4. Aarav team reel visible to Dev, not Riya; other-org account cannot see it. Re-check an organization reel. Avoid real sensitive data in demo.
