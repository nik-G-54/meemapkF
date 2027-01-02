# Meem Connect
**Your people. Your space.** A private organizational social platform inspired by the problem of scattered college-society memories, updates and photos. BDCOE is the motivating example; demo content is entirely fictional and not an official deployment.

## Phase 5D — engineering release candidate

Offline text outbox (SQLite), network-aware lifecycle, revocable JWT sessions with refresh rotation, Jest/RNTL, Zod response validation, release profiles and CI. See [Phase 5 engineering report and device checklist](docs/MEEM_CONNECT_PHASE5.md). Expo Go remains supported. External cloud services and real-device Phase 5 acceptance are pending.

## Phase 4B — Private Reels (historical checkpoint)
A dedicated vertical reel feed for short MP4 clips, with organization/cohort/team audiences, protected covers, server-measured duration, autoplay only in the active viewport, mute, likes and comments. Long-form videos remain in Home. See [Phase 4B implementation and manual acceptance checklist](docs/MEEM_CONNECT_PHASE4B.md). No additional SDK/native dependencies.

![Phase 4B private reel — actual browser, synthetic test video](docs/screenshots/phase4b-reel-web.png)

## Run the interview MVP
Use **both** Phase 5D branches (this mobile client no longer uses the old hosted public MemeReels API). On a laptop, open two terminals:
```bash
# Terminal 1 — backend
git clone -b interview/meem-connect-phase-5d https://github.com/nik-G-54/meemapk.git MeemConnect-backend
cd MeemConnect-backend
# Install once on Ubuntu/Debian if FFmpeg is missing:
sudo apt update && sudo apt install ffmpeg
npm ci
npm run demo
```
```bash
# Terminal 2 — mobile
git clone -b interview/meem-connect-phase-5d https://github.com/nik-G-54/meemapkF.git MeemConnect-mobile
cd MeemConnect-mobile
npm ci
npx expo start --lan --clear
```
Scan QR in Expo Go; phone and laptop must be on the same trusted Wi-Fi. If automatic host detection fails, copy .env.example to .env and set `EXPO_PUBLIC_API_URL=http://YOUR_LAPTOP_LAN_IP:5000/api/connect`; restart Metro. Open http://YOUR_LAPTOP_LAN_IP:5000/api/health on phone to diagnose. Use the laptop's Wi-Fi IP, not localhost. This is an isolated HTTP LAN demo; real deployments need HTTPS. No paid service, APK or cloud deployment is required.

Demo accounts appear on the login screen after the new backend responds. Tap a fictional account then sign in. All four demo accounts use MeemDemo2027! (demo mode only). Data and JWT sessions reset when the demo server restarts. Do not upload real personal or organizational material. Mongo mode and isolated seeding instructions are in the [backend README](https://github.com/nik-G-54/meemapk/tree/interview/meem-connect-phase-5d).

## Working scope (Phase 4B historical baseline — see Phase 4C/4D/5 docs for expansions)
- Signed-in organization feed, distinct loading/failure/empty/refresh states, pagination/FlashList.
- Text/photo/meme/achievement/event-type posts (event type is a post category, not an event calendar).
- Protected photo access using bearer headers and disabled disk cache.
- Private MP4 video posts (10 MiB maximum), actual protected JPEG covers, measured duration, optional cover frame picker, upload progress, lazy on-demand player, native byte range requests with authenticated headers; web uses ephemeral authenticated blobs. No video download during feed scroll. Play/pause, seeking, background pause and resource cleanup.
- Idempotent likes with optimistic rollback/reconciliation, text comments, profile name editing.
- Organization, cohort and team post audiences; the server derives group IDs from the active membership. Direct post/photo/like/comment access is scoped too.
- Server-enforced admin-only announcement type; admins have no override for other groups. Organization switching where applicable.
- Meme Studio has a dedicated gesture canvas, movable text/emoji/image/GIF/shape layers, undo/redo, layer order, deletion, text editing, freehand drawing and accessible nudge/reset controls. Artwork exports to a static JPEG draft; GIFs animate only in preview. No animated reel export yet.
- SecureStore on native, hydration gate, sign-out/switch account clears tenant/user-scoped query and mutation caches. Web demo keeps token in memory. Login requires pre-provisioned membership; no public auto-registration.

## Engineering
React Native / Expo SDK 58 / TypeScript / Expo Router / Axios / TanStack Query / Zustand / React Hook Form / Zod / FlashList / Expo Image / Expo SecureStore / Reanimated + Gesture Handler / React Native View Shot. Express, JWT, bcrypt, Multer and Mongoose on backend. Expo Video is the sole added native package in Phase 3, SDK 58-compatible and included in Expo Go; no SDK major upgrade or custom development build required for this MVP. Phase 4A reuses these native dependencies; it introduces local FFmpeg/ffprobe on the backend only. See [Phase 4A engineering notes](docs/MEEM_CONNECT_PHASE4A.md), [Phase 3 engineering notes](docs/MEEM_CONNECT_PHASE3.md), [Phase 2 engineering notes](docs/MEEM_CONNECT_PHASE2.md) and docs/MEEM_CONNECT_PHASE1.md for architecture, limitations and verification.
```bash
npm run test:editor # Node 22.18+ or 24+
npm run typecheck
npm run lint
npx expo-doctor
npm run export:android
```

## Demo preview
Actual browser smoke-test screenshots at a 390×844 mobile viewport, using fictional data (not Android device captures).

<p>
<img src="docs/screenshots/bdcoe-feed-web.jpg" width="260" alt="BDCOE fictional organization feed">
<img src="docs/screenshots/other-tenant-web.png" width="260" alt="Studio North separate organization feed">
<img src="docs/screenshots/profile-web.png" width="260" alt="Member profile with role, cohort and team">
</p>

Phase 2 audience picker (actual browser smoke test):

<img src="docs/screenshots/phase2-audience-web.png" width="260" alt="Organization, cohort and team audience controls">

Phase 3 private video composer and playback (actual browser test with a synthetic silent test pattern, not a real event):

<p><img src="docs/screenshots/phase3-upload-web.png" width="260" alt="Private video upload"> <img src="docs/screenshots/phase3-player-web.png" width="260" alt="Protected video playback"></p>

Phase 4A actual browser smoke screenshots with a synthetic silent video test pattern, not a real device or real event:

<p><img src="docs/screenshots/phase4a-cover-web.png" width="245" alt="Choose a two-second MP4 cover frame"> <img src="docs/screenshots/phase4a-studio-web.png" width="245" alt="Editable artwork layers and undo/redo"></p>

<img src="docs/screenshots/phase4a-video-card-web.png" width="320" alt="Protected video poster and measured duration">

### Phase 4A repair (device feedback)
Restart both updated clones. Check `curl http://localhost:5000/api/connect/info` returns `previewRevision: 2`. New MP4 drafts show an automatic local preview and duration; legacy feed previews are recovered with bounded protected server-side processing. Meme Studio's Select mode now exposes Smaller and Larger, and the dedicated GIFs tool includes offline stickers and a GIF Files picker.

Optional online GIF search: create a beta API key at [GIPHY Developers](https://developers.giphy.com/dashboard/), add `EXPO_PUBLIC_GIPHY_API_KEY=your_beta_client_key` to the ignored frontend `.env`, and restart Expo. The key is a client-visible beta key, not a private secret; never commit it. The editor works without a key, and GIF photo exports are still images. No packages were added. Online search regression uses mocks; real provider access depends on your key/network.
