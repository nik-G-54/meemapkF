# Phase 4C — bounded private video storage

- Native upload: regular video 50 MiB; reels 20 MiB. Web upload/playback remains 10 MiB to bound authenticated Blob allocation. Legacy server limits are reported/fall back to 10 MiB.
- Backend stages files to disk with bounded concurrency and quota; media remains behind authorization and single HTTP range reads. Legacy inline video reads remain supported. Real storage adapter is a single-process filesystem, not distributed production storage.
- No new dependencies. Automated verification: 75 backend tests, 12 frontend editor/media tests, TypeScript and lint passed.
- Android exit check: upload an owned 11–15 MiB regular MP4 and short reel, verify duration, cover, playback/seek, restricted account denial; try exceeding limit, retry after connection interruption. Web displays a mobile-only message for larger media.
- Both apps use the same LAN URL. Restart demo backend and frontend after pulling; session/data reset on demo restart.
- Persistent Mongo mode requires a dedicated private persistent volume and single writer. Backup/reconciliation, resumable transfer, distributed storage and physical-device verification remain pending.
