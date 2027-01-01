# Meem Connect — Phase 3 private video
## Checkpoint
The user reported all Phase 2 manual Android scenarios passed on Jan 1, 2027, including announcements and the full cohort/team/organization isolation checklist. Phase 2 remains the verified fallback. Phase 3 uses separate branch `interview/meem-connect-phase-3` in both repositories. Only the Expo SDK 58-compatible expo-video dependency is new. Use the same LAN API environment and run npm ci in the mobile clone once after switching branches.

## What works
- Select an MP4 under 10 MiB from the gallery; choose an existing organization/cohort/team audience. Caption is optional. The selected media, caption and scope stay attached to the draft if upload fails. Upload progress is determinate when the transport provides a total and indeterminate otherwise.
- The feed renders lightweight video cards, not a video player per list cell. Explicitly opening Watch video checks post access with a fresh query and creates a single video player.
- Native expo-video requests the MP4 with a bearer header and no persistent caching. The server authorizes each GET/HEAD/range request. It validates the single byte range, returns 200 or 206 and proper Content-Length/Content-Range, or 416 for unsupported/unsatisfiable ranges. The server never accepts a client-provided group or role.
- Browsers cannot add custom headers to an HTML video request, so the web fallback uses an authenticated fetch of the bounded video into an ephemeral Blob URL, cancels in-flight loads on unmount and revokes the URL. Native delivery retains the range-request benefit.
- Native video controls plus play/pause, error/retry, buffering feedback. Playback pauses on navigation blur or app background; expo-video's useVideoPlayer releases the player on unmount. Scoped session changes clear queries and remount the viewer.
- Feed responses contain videoBytes/hasVideo, not actual MP4 bytes. MongoDB binary field select:false prevents default queries from pulling the video.

## Why these decisions matter in an interview
1. FlashList virtualization is not enough if every feed row allocates a native decoder; lazy player creation avoids this allocation and media download.
2. HTTP range requests support efficient seeking and partial transfer from the API. The backend reads a capped file into memory before slicing, so do not describe it as scalable disk/object-store streaming.
3. Backend access is checked independently of UI controls. Authorization applies to HEAD and all GET ranges, not just the feed.
4. Private content should not be cached to persistent storage without a defined policy. No JWT in query strings or public video URLs. The app cannot retract already-buffered/downloaded bytes.
5. Multipart upload, progress, retryable states, bounded file validation and tests are practical mobile-to-backend engineering.

## Android verification
Run both Phase 3 branches. In the existing frontend clone, run npm ci to install expo-video. Reuse the LAN IP URL, restart the backend and Expo Go. Select a short MP4/H.264 clip <= 10 MiB.
- Aarav: post a Development-team video, check progress, Watch video, play/pause, seek and back navigation; check background pause.
- Dev (same team, different cohort): can see/play the team video; Riya (different team) and Sam (other tenant): cannot see it.
- Create an organization video and verify all BDCOE members can watch it.
- Reject oversized/non-MP4 media; simulate failed upload by stopping the demo server (restart resets all demo data/session) or disconnecting Wi-Fi temporarily. Check draft retention and error, restore connection and retry if still signed in.
- Retest existing text/photo/Meme Studio and announcement flow.
- No real private content in demo mode.

## Automated verification
Backend 47/47 tests passed (36 regression + 11 video checks). Tests use a small, generated silent MP4 fixture; no copyrighted media. Includes actual HTTP upload/retrieval, seek slices, headers, rejected invalid/oversized input, authorization, membership changes, and schema assertions.
Frontend TypeScript, ESLint and Expo Doctor (20/20) passed.
- Android Hermes bundle export and web export passed on the final source. No APK was generated.
- npm ci dry-run succeeded using the updated lockfile.
- Real browser smoke test at 390×844 against the local API: gallery picker, 36 KB / 4 s metadata, injected 503 upload failure + retained draft + successful retry, zero video GETs while in feed, injected video GET failure + successful retry, authenticated Blob playback, play/pause, seek, unmounted player on back, same-team playback and other-team/other-tenant isolation. The successful source was a generated silent test-pattern clip, not a real BDCOE event.

Actual web screenshots (not native-device screenshots):

<img src="screenshots/phase3-upload-web.png" width="260" alt="MP4 video attachment in the composer"> <img src="screenshots/phase3-player-web.png" width="260" alt="Playing a protected test-pattern video">

## Limitations and next steps
User's Phase 3 physical Android testing is still required. Native range requests are supported by the backend and expo-video header configuration; actual device playback, fullscreen, seeking and background pause are not independently observed yet. The web viewer fetches the complete capped MP4. Server reads capped bytes to memory rather than streaming directly from object storage. No live MongoDB verification, public deployment, HLS, automatic transcoding, codec/virus scanning or video thumbnail generation. No paid service. Event albums are explicitly deferred to the community features milestone to keep the pre-interview checkpoint stable.
