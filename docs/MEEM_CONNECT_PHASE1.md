# Meem Connect — Phase 1 checkpoint
Date: 1 January 2027 (IST). The product direction supersedes the old MemeReels roadmap; Phase 0 engineering fixes and evidence remain unchanged.

## Scope & architecture
- Branch from frontend 9f8b2b181e0e190002c47f0d44aa7d525e6a911d and backend 40f1e787044245123fc1d8a4fe0b01c6ac8e8c11 on `interview/phase-0`; new branch `interview/meem-connect`; main not changed.
- React Native route screens → typed API client + TanStack Query → Express Connect API → common membership authorization → repository (explicit in-memory demo or Mongo).
- Separate ConnectAccount, ConnectOrganization, ConnectMembership, ConnectPost, ConnectComment collections. Membership unique(user,org), feed index(organization,audience,createdAt,id); legacy public routes not mounted.
- Auth checks JWT issuer/audience/signature/expiry, then account, active organization membership, and tenant-scoped direct post access. Feed projection returns only display name, typed content and counts. No arbitrary audience or spoofed author/organization from body.
- Photos use protected bearer endpoint; demo uses generated workshop photo and fictional text. Mongo embeds small image bytes for the MVP with no-store responses, not public media URLs. Image signature/size checked; production-grade re-encoding and storage later.
- Query keys contain session epoch/account/org; private caches removed on account or workspace switch. Optimistic like uses explicit idempotent PUT, rolls back only affected item and reconciles server count. Save drafts survive failure. Refresh errors retain cached feed, except authorization errors invalidate session.
- Phase 1 supports organization-wide audience exclusively. Roles/cohorts/teams are metadata, not yet restricted-group authorization. Phase 2 adds group visibility and authority policy.
- No old hosted endpoint used, no real BDCOE deployment, no paid services, no APK/release.

## Verification before calling it ready
- npm run typecheck, npm run lint, Expo Doctor, Android export, backend tests.
- Check same-Wi-Fi phone /api/health, Expo Go launch, Aarav sign-in, feed photo, like/comment, photo/text creation, edited artwork attachment, sign-out, Riya access to BDCOE content, Sam access to separate Studio North tenant only. Test failed connection/retry and a failed upload keeps draft.
- Production Mongo mode not exercised in the agent environment (no service or DB credentials); real Android device unavailable. The in-memory demo uses real server HTTP endpoints and access middleware; it is not MongoDB persistence. Demo writes reset on restart. 
- No real-video claim, no group restrictions claim, no deployment claim. No real private content without a production security review.

## Interview explanation
"BDCOE's event memories and internal updates were scattered across messaging groups. I built a private organizational community with authenticated tenant isolation, a mobile feed and creative photo editor. The demo has two fictional tenants. A different-organization account cannot retrieve a member post, even if it knows its ID. In the next phase I am adding batch/team-level access." Show verified features only.

## Executed verification
| Gate | Actual result |
|---|---|
| Fresh npm ci (separate directories) | Frontend 844 packages; backend 111 packages; both successful |
| TypeScript | Zero errors |
| ESLint | Zero errors/warnings after final source changes |
| Expo Doctor | 20/20 (SDK 58.1.5; agent reports Expo Go compatible) |
| Android Metro/Hermes export | Final export succeeded; ~6 MB reported bundle, not APK |
| Web static export | Passed |
| Backend npm test | 23/23 (6 legacy middleware, 17 new Connect route/model checks) |
| Live local browser UI | Login, protected image fetch, comments, text creation, injected 503 failure + preserved draft + retry, like, profile edit, sign-out/sign-in, same-tenant read, outsider isolation passed |
| UI capture | Inspected actual browser screens at 390×844; samples under docs/screenshots |
| Mongo mode/device | Not executed; Android physical launch, photo picker/upload and Canvas binding still require phone check. Backend photo upload/download tested over HTTP. |

Backend branch commit: b041572d3d8f2137bc173980305409ca78ca1f59 (23/23 remote blobs matched local). Main and Phase 0 backend unchanged.

Web smoke was run against the local, in-memory Express demo (not mocks except deliberately injected save failure). No actual users or production data. The browser dev server initially did not deliver a usable smoke test; static Expo export with the packaged Chromium succeeded. Web single-page client output was chosen since the Node API is separate. Native Expo Go compatibility is a tooling check, not proof of Android runtime. Please run physical-device steps before the interview.
