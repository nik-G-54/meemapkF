# Meem Connect
**Your people. Your space.** A private organizational social platform inspired by the problem of scattered college-society memories, updates and photos. BDCOE is the motivating example; demo content is entirely fictional and not an official deployment.

## Run the interview MVP
Use **both** Phase 3 branches (this mobile client no longer uses the old hosted public MemeReels API). On a laptop, open two terminals:
```bash
# Terminal 1 — backend
git clone -b interview/meem-connect-phase-3 https://github.com/nik-G-54/meemapk.git MeemConnect-backend
cd MeemConnect-backend
npm ci
npm run demo
```
```bash
# Terminal 2 — mobile
git clone -b interview/meem-connect-phase-3 https://github.com/nik-G-54/meemapkF.git MeemConnect-mobile
cd MeemConnect-mobile
npm ci
npx expo start --lan --clear
```
Scan QR in Expo Go; phone and laptop must be on the same trusted Wi-Fi. If automatic host detection fails, copy .env.example to .env and set `EXPO_PUBLIC_API_URL=http://YOUR_LAPTOP_LAN_IP:5000/api/connect`; restart Metro. Open http://YOUR_LAPTOP_LAN_IP:5000/api/health on phone to diagnose. Use the laptop's Wi-Fi IP, not localhost. This is an isolated HTTP LAN demo; real deployments need HTTPS. No paid service, APK or cloud deployment is required.

Demo accounts appear on the login screen after the new backend responds. Tap a fictional account then sign in. All four demo accounts use MeemDemo2027! (demo mode only). Data and JWT sessions reset when the demo server restarts. Do not upload real personal or organizational material. Mongo mode and isolated seeding instructions are in the [backend README](https://github.com/nik-G-54/meemapk/tree/interview/meem-connect-phase-3).

## Working scope
- Signed-in organization feed, distinct loading/failure/empty/refresh states, pagination/FlashList.
- Text/photo/meme/achievement/event-type posts (event type is a post category, not an event calendar).
- Protected photo access using bearer headers and disabled disk cache.
- Private MP4 video posts (10 MiB maximum), upload progress, lazy on-demand player, native byte range requests with authenticated headers; web uses ephemeral authenticated blobs. No video download during feed scroll. Play/pause, seeking, background pause and resource cleanup.
- Idempotent likes with optimistic rollback/reconciliation, text comments, profile name editing.
- Organization, cohort and team post audiences; the server derives group IDs from the active membership. Direct post/photo/like/comment access is scoped too.
- Server-enforced admin-only announcement type; admins have no override for other groups. Organization switching where applicable.
- Canvas Studio preserves drawing, shapes, stickers, text and pan/pinch/rotation; edited artwork is attached to a draft before publishing. Audio/external meme templates intentionally retired.
- SecureStore on native, hydration gate, sign-out/switch account clears tenant/user-scoped query and mutation caches. Web demo keeps token in memory. Login requires pre-provisioned membership; no public auto-registration.

## Engineering
React Native / Expo SDK 58 / TypeScript / Expo Router / Axios / TanStack Query / Zustand / React Hook Form / Zod / FlashList / Expo Image / Expo SecureStore / Reanimated + Gesture Handler / React Native View Shot. Express, JWT, bcrypt, Multer and Mongoose on backend. Expo Video is the sole added native package in Phase 3, SDK 58-compatible and included in Expo Go; no SDK major upgrade or custom development build required for this MVP. See [Phase 3 engineering notes](docs/MEEM_CONNECT_PHASE3.md), [Phase 2 engineering notes](docs/MEEM_CONNECT_PHASE2.md) and docs/MEEM_CONNECT_PHASE1.md for architecture, limitations and verification.
```bash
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
