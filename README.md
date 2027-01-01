# MemeReels

React Native + Expo social feed and interactive meme canvas, backed by an Express/MongoDB API. This repository is the mobile client; the backend is [meemapk](https://github.com/nik-G-54/meemapk).

## Run on Android with Expo Go

- Use a current Node.js version supported by Expo SDK 58 (the Phase 0 checks use Node 24).
- `npm ci`
- Optionally copy `.env.example` to `.env` to change the public API URL. Retain the default hosted backend if it is available; when testing a local backend from a phone, use the laptop's reachable LAN IP and port rather than `localhost`.
- `npm start` and scan the QR code with a compatible Expo Go version while the phone/laptop are on the same network.
- Verify the backend `/api/health` endpoint before testing authenticated flows.

## Local quality checks

- `npm run typecheck`
- `npm run lint`
- `npx expo-doctor`
- `npm run export:android` (JavaScript/asset bundle only; this does not produce an APK or prove device execution).

## Development checkpoints

See [PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for current verification state and [ROADMAP.md](docs/ROADMAP.md) for incremental phases. The main branch is preserved while changes are verified in separate branches.
