# Meem Connect — Phase 2 scoped access and authorization
## Stable checkpoint
Both repos use branch `interview/meem-connect-phase-2`, based on `interview/meem-connect`. No dependency additions or native build configuration changes. Phase 0, Phase 1 and main remain separate. The user reported 15/15 Phase 1 scenarios passed on Android Jan 1, 2027: invalid credentials, sign out/in, session restore, text/photo/Canvas Studio creation, like/unlike, comment, refresh, same-tenant visible/cross-tenant hidden, profile edit, backend failure and recovery. This is a user-reported result, not independent remote device testing.

## Scope
- Compose supports entire organization, own graduation cohort or own assigned team; absent groups are not offered.
- Post cards identify the audience. Admins alone may create the announcement type.
- Backend checks authenticated active accounts and current active organization membership on each request. JWT identifies the user; it does not grant a client-provided role or group.
- Shared policy in connect/policy.js makes the in-memory predicate and Mongo query use the same allowed conditions. Scope is applied before page slicing/limiting; direct post, protected photo, reaction and comment routes all require visibility. Same-org wrong group returns 404; non-member 403. Role is checked for announcement publishing, not used as a read bypass.
- The Mongo model validates audience/group combinations and indexes tenant, audience/group and creation order. Group values originate in provisioned membership. Role and group revocation have immediate effect on subsequent API requests with the same token.

## Interview demo
| Account | Cohort | Team | Role | Can read Aarav's cohort post? | Aarav's team post? |
| --- | --- | --- | --- | --- | --- |
| Aarav | 2028 | Development | Admin | Yes | Yes |
| Riya | 2028 | Design | Member | Yes | No |
| Dev | 2030 | Development | Member | No | Yes |
| Sam | Other organization | Other organization | Member | No | No |

1. Sign in as Aarav; publish a cohort post and a team post plus an organization announcement.
2. Switch to Riya; the cohort post and announcement are visible; the Development post and announcement creation option are absent.
3. Switch to Dev; the team post and announcement are visible; the 2028 post is absent.
4. Switch to Sam; the BDCOE posts are absent.
5. Retest photo/Canvas Studio with a restricted scope; check session restoration, direct interactions, and account switching.
Data and tokens reset when the isolated demo backend restarts. Existing LAN configuration remains valid. Use this branch on both frontend and backend.

## Engineering discussion
Tenant boundary + role-based permission (announcement) + membership-attribute-based visibility (cohort/team). Hiding a control in the app is UX, not the security boundary. API tests deliberately send forged fields, guessed post IDs and direct media/comment/reaction requests to verify server enforcement. Filtering before pagination avoids fetching unrelated posts and returning incomplete pages. Scope derives from membership rather than trusting client input. Query data clearing on session change prevents cross-account cache leakage.

## Verification
- Backend `npm test`: 36/36, including 13 new audience/policy checks. HTTP tests use in-memory fixtures; Mongo scope/model tests assert the query and schema, not a live DB.
- Frontend TypeScript, ESLint, Expo Doctor: passed (20/20 Doctor checks).
- Web export and Chromium smoke test against the actual local API: all four account scenarios passed. Verified real POST/GET API results, audience labels, admin-only announcement control, account switching and cross-cohort/team/tenant isolation. Screenshot below is a 390×844 browser viewport, not a physical device.

![Audience choices in the working web demo](screenshots/phase2-audience-web.png)

## Limitations
Phase 2 must still be checked in Expo Go on the physical Android phone. Live MongoDB integration, durable private object storage, production deployment/HTTPS, onboarding and complete admin/group management are not verified or implemented as production features. The demo uses memory and fictional users. No additional paid service was used. Video, events and production enhancements are deferred to later phases.
