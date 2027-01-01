# MemeReels incremental delivery

Goal: one reliable, explainable Android portfolio app; use features and tools only when they solve a real problem.

| Phase | Scope | Exit gate |
|---|---|---|
| 0 | Reproduce existing app; align SDK dependencies; fix compile/lint blockers; auth middleware smoke tests; backend and device verification | Build/quality checks pass and physical device opens feed, or clearly document blocked checks |
| 1 | Interview release: brand/UI, auth/session handling, feed errors, editor/post, profile, comments, like reconciliation, basic security, tests, docs, APK if feasible | Runnable device demo with failure states checked and stable commit |
| 2 | Persistent offline drafts, network-aware upload, caching, media lifecycle and real profiling | Measured improvements and offline/relaunch tests |
| 3 | Reliable upload queue/idempotency, notifications/deep links, monitoring, CI, E2E and release | Reproducible tested release |

Do not merge unverified work, report unmeasured performance metrics, or add competing libraries purely for resume keywords. Retain a working checkpoint after each phase.

## Known work for phase 1

- Feed API failures are currently rendered as empty feed; distinguish with retry UI.
- Do not log out a user on temporary network failures; handle authentication status separately.
- Clear/partition account-specific query cache on session change and reconcile optimistic like changes against server response.
- Review backend validation, rate limiting, public response fields and upload restrictions; test against a non-production database before deployment.
- Review media URLs and rights; use own or authorized assets, with fallback for unavailable media; avoid claiming actual video generation (the canvas creates images with optional audio metadata).
- Replace template tab/screen remnants and improve accessibility; prove Android runtime and prepare interview demo.
