# Repository instructions for I Love People

Updated November 22, 2026. Read docs/PROJECT.md, docs/IMPLEMENTATION_STATUS.md, docs/ARCHITECTURE.md, docs/DECISIONS.md, and docs/PROJECT_GUIDELINES.md before changes.

This project is a private responsive website with a $0 monthly hosting target. The active roadmap is in docs/PROJECT.md. Implement phases in order when requested. Phases 0 through 5 are accepted. The private release is live on protected Production. See docs/IMPLEMENTATION_STATUS.md for release evidence. Imported resume-project files in docs/reference preserve historical source material.

Read docs/DESIGN_STANDARDS.md for UI, code, and documentation changes. Apply its typography, semantic tokens, spacing, accessibility, interaction states, and visual review gates from Phase 0. Use local Supabase and synthetic data for repeatable development checks before hosted verification.

- Preserve React/TypeScript and Python boundaries. Routers adapt HTTP, services own business logic, and repositories alone access application data. Alembic owns application schema migrations. Supabase owns its authentication schema.
- Use managed Supabase Auth. Never store plaintext passwords or implement custom password cryptography. Derive ownership from verified identity. Test API authorization and RLS with two synthetic users.
- Keep privileged provider/database/deployment credentials on the server or in trusted CI secrets. Redact passwords, tokens, reset links, personal notes, and push endpoints from logs. Bundle UI assets locally. Add no telemetry.
- Use Python 3.12+, Node 24, pnpm 11.19.0, locked dependencies, and generated OpenAPI types. Establish scripts/tasks.py check and api in Phase 0 before claiming they can run here. Regenerate contracts after API changes.
- Treat the original product backlog as ideas. Web platform scope and release gates follow docs/PROJECT.md. Closed-browser reminders require a verified hosted sender and real-device testing.
- Distinguish local checks, hosted CI, deployment smoke, and device evidence. Use synthetic data for tests. Do not infer successful deployment or security from documentation.
- Before ending work, maintain AGENTS.md, docs/ARCHITECTURE.md, docs/IMPLEMENTATION_STATUS.md, docs/DECISIONS.md, docs/SKILLS.md, and docs/PROJECT.md. Preserve original references and report outstanding checks accurately.

Session November 17, 2026 adapted imported documents into the web roadmap and recorded managed authentication, ownership rules, hosting assumptions, and acceptance gates. No application implementation or deployment exists yet.

Documentation organization, November 17, 2026. Active project documents live in docs/. Keep this AGENTS.md at the repository root. Historical source-project documents remain in docs/reference and are archival material. Use docs/README.md as the documentation index. Seven supporting documents were moved and their local links checked.

Interface planning, November 17, 2026. docs/INTERACTION_SPEC.md outlines the active roadmap's screens and interactions and distinguishes later backlog ideas. A synthetic interactive mockup is available in the design chat. It is a planning preview outside application source; all implementation phases and hosted/device acceptance gates remain pending.

Foundation implementation, November 17, 2026. The user approved beginning development from the mockup. React/Vite source, Python health API, generated contracts, Alembic baseline, Supabase local configuration, check tasks, and a credential-free GitHub checks workflow now exist. `/design` is an explicitly synthetic reference, not a private-data release. Run `.venv/Scripts/python.exe scripts/tasks.py check` on this Windows setup; README.md documents setup and browser checks. The Docker follow-up below verifies the local Auth/database foundation. Hosted CI, preview deployment, and real-device gates remain unverified. Do not advance to Phase 1 until Phase 0 acceptance is met.

Docker follow-up, November 17, 2026. Docker Engine 29.9.3 started local Supabase successfully. The baseline migration, database-backed readiness, two synthetic login/recovery journeys, signup blocking, and cleanup passed. Database tasks capture credentials instead of logging them. The dedicated network requests loopback binding, but Docker Desktop still reported all-interface published ports; use synthetic data and stop services after checks until effective binding is resolved. Hosted CI/deployment and product authentication/RLS remain pending.

Hosted-gate follow-up, November 17, 2026. The user requested Phase 1 and then explicitly chose to finish Phase 0 hosted gates first. Phase 1 remains unstarted. Local source checks passed again. Added a read-only `hosted-smoke` task and manual CI dispatch; neither establishes hosted acceptance. The available GitHub credential was rejected (HTTP 401); no linked Vercel project or connected hosted integrations was available. Provider access and an isolated synthetic preview are required to continue.

GitHub connection follow-up, November 17, 2026. GitHub is now connected. [Checks run](https://github.com/TonyL-dev/I-Love-People/actions/runs/44232670563) passed on Linux for `34305ba27752de65f6e5223b391b1aa26b7da55a`: source checks, 16 browser tests, and Docker-backed migration/readiness/two-user Auth checks. The earlier local Git credential HTTP 401 is not a connector-access blocker. Vercel/Supabase are not yet connected; preview deployment, effective local binding, and device gates remain pending. Local hosted-smoke changes are not pushed.

Supabase provisioning follow-up, November 17, 2026. The user approved Smooshy, Canada Central, $0 only. Supabase quoted $0/month and created `i-love-people-preview` (`efuixughigoyyyflyelm`), now ACTIVE_HEALTHY. A read-only SELECT 1 passed, application schemas are empty, and security advisors returned no lints. Alembic is not applied and hosted Auth configuration is unverified. Vercel is connected on Hobby but still denied Smooshy scope access (403) after the user reported approval; a fresh team-consent link was requested. No Vercel deployment or secret was configured.

Vercel preview follow-up, November 17, 2026. Team consent now succeeds. Existing project `i-love-people` was discovered, linked with an ignored local project/team descriptor, and set to Node 24. Created synthetic Preview deployment `dpl_2Tr3g1qkzQBuesna9UdEbSpZYBVs` from CI-passed commit `34305ba`; it is READY. HTTPS SPA routes, built assets, security headers, health, no-store API responses, and unknown API 404 passed via authenticated Vercel fetch. `/api/ready` returns generic 503 because no database URL is configured. Awaiting a user-supplied credential in ignored `.env.preview` for Alembic and the Vercel Preview Secret. No production promotion or schema migration ran.

Hosted connection follow-up, November 18, 2026. The supplied direct preview URL passed format/project/SSL validation but its hostname failed local DNS resolution (11001). Alembic did not reach the database and no Vercel secret was configured. Requested the full Session pooler URI in ignored `.env.preview`; credentials were not printed. Existing architecture and phase sequencing are unchanged; hosted readiness remains pending.

Hosted database gate, November 18, 2026. The Session pooler connection works. Alembic applied `0001_foundation` twice and verified metadata isolation from anon/authenticated. `ILP_DATABASE_URL` is a sensitive Vercel Preview-only variable. Redeployed CI-passed `34305ba` as Preview `dpl_8E33qgjzEaizmJforFHnrs1HhtUL`; READY and hosted readiness now 200. Full HTTP routing/assets/headers/health/readiness/404 checks passed through authenticated fetch. No production promotion occurred. Phase 0 still has local port-isolation and device/review gates; Phase 1 remains unstarted.

Local isolation follow-up, November 18, 2026. `scripts/docker_loopback.py` adapts the pinned Supabase CLI’s Docker create/run calls only within its subprocess PATH, setting explicit loopback port mappings before startup. `scripts/local_services.py` generates the native launcher with pinned dev-only distlib, checks actual published ports, and stops the stack if startup isolation fails. Local status/credential reads also enforce the port check. No global Docker/firewall setting changed. Real-device steps are in docs/DEVICE_REVIEW.md; do not infer a pass from desktop browser tests. The stack is stopped at handoff.

Device evidence and sequencing, November 18, 2026. November 18, 2026: user-reported pass on iPhone 16 Pro, iOS 27.2, for all non-VoiceOver steps in DEVICE_REVIEW.md. VoiceOver was explicitly not tested. This is user-reported device evidence, not an agent-observed session. The written Phase 0 acceptance (reproducible local foundation, passing checks, recorded hosted smoke) is satisfied; device Safari review is additionally reported passed. VoiceOver is carried as an unverified pre-release accessibility check under DESIGN_STANDARDS.md, not silently marked passed. Earlier statements treating VoiceOver as a prerequisite for Phase 1 were too strict. Phase 1 implementation now begins under the original user request.

Phase 1 local implementation, November 18, 2026. Managed Auth login/recovery, memory-only sessions, verified API identity, owned timezone profiles and forced RLS are implemented. Source checks (53 Python/7 frontend tests), 30 browser checks, real local browser recovery and two-user API/Data API isolation/revocation pass. Hosted Phase 1 remains pending provider setup in docs/AUTH_SETUP.md, exact-source CI/deployment, hosted security checks and owner-email recovery. Do not claim Phase 1 acceptance or begin Phase 2. The user reports Phase 0 non-VoiceOver iPhone checks passed; VoiceOver remains untested.

Phase 1 handoff, November 18: local review branch `codex/phase-1-login-privacy` is not published. The connected GitHub integration rejected tree publication with HTTP 403 (Resource not accessible by integration), so current-source hosted CI is pending. Supabase setup and owner-email recovery in docs/AUTH_SETUP.md remain required. Local verification passed; hosted Phase 1 acceptance is not claimed.

Hosted Auth follow-up, November 18, 2026. Provider signup/anonymous Auth are verified disabled. Alembic through 0003_profile_timezone and actual hosted two-user Auth/Data API checks with local ASGI pass, including password rules, ownership, logout/disabled-account rejection and synthetic cleanup. JWT verification permits five seconds of clock skew after measuring a two-second provider lead. Full source checks pass (55 Python/7 frontend). Preview-only public Auth settings are stored; the admin test key is never deployed. GitHub write authentication still blocks CI and exact-source deployment. Owner-email recovery, rate-limit values and new-screen device evidence remain open; Phase 1 is not accepted.

GitHub follow-up, November 18: user reconnection restored connector writes; a tree-write probe passed. Publishing the review branch and verifying CI/Preview are in progress. No Phase 1 acceptance is inferred before those and owner-email recovery pass.

Protected Preview integration, November 18: commit c031afa passed GitHub CI run 44340365242, including both Linux jobs. Live smoke found an injected Vercel feedback script; Preview Feedback was disabled and the same source rebuilt. HTTP/deployed two-user API/RLS checks then passed, but browser login exposed that credentials=omit blocked the hosting protection cookie. Same-origin API/config/health requests now retain only same-origin cookies; cross-origin Supabase requests continue to omit cookies. Application authentication still requires the verified bearer token. A protected-cookie browser regression passes locally. The fix is being published and reverified; earlier Preview URLs are not the final recovery target. Owner-email recovery and device evidence remain pending.

Final Phase 1 Preview, November 18: application commit e60a47f is published in draft PR #1. CI run 44341998540 passed both Linux jobs (31 browser tests plus real local Auth/database/browser checks). Protected Preview https://i-love-people-o73m6xnlh-smooshy.vercel.app passes HTTP, deployed two-user API/RLS/revocation and live browser login/preferences/reload/logout/expiry checks. Synthetic users and temporary access storage were cleaned up. Deployment Protection remains enabled; Preview Feedback is disabled. Owner-email recovery, final redirect configuration, rate-limit values and account-screen iPhone evidence remain pending; VoiceOver remains untested. No Phase 1 acceptance, Phase 2, merge or Production promotion.

Phase 1 accepted, November 18, 2026. The user confirmed final redirects, real owner-email recovery/replacement-password login and the iPhone Safari account journey with no screen/keyboard problems; rate limits are recorded in docs/AUTH_SETUP.md. A disposable hosted browser recovery independently passed redirect/password replacement, old-password rejection and used-link rejection without sending email, then verified cleanup. Together with CI and deployed privacy checks for e60a47f this meets Phase 1 gates. Do not begin Phase 2 without a request. VoiceOver remains untested before private release. No merge or Production promotion occurred.


Phase 2 implementation, November 18, 2026. People CRUD/search/archive/restore, private priority and independent cadence, dated meetup history/notes, future-date validation, optimistic revisions and transactional idempotency receipts are implemented locally. Alembic 0004 owns the new forced-RLS tables and invoker RPC; application data remains caller-scoped. Local source, database/two-user and live browser evidence is recorded in docs/IMPLEMENTATION_STATUS.md. Hosted Phase 2 CI/migration/Preview and new iPhone/VoiceOver review remain unverified. No Phase 3, merge or Production promotion.


Phase 2 hosted rollout, November 18: review branch codex/phase-2-people-meetups and draft PR #2 are published. Initial commit 7c6e268 passed Linux CI 44396348593; hosted Alembic 0004 and protected Preview deployment succeeded. Hosted conflict checks exposed retries/timeouts for deliberate SQLSTATE 40001 errors. Alembic 0005 and explicit PT409 mapping fix the provider difference; current-source CI and final deployed checks are in progress. No Phase 2 acceptance, merge or Production promotion.


Phase 2 hosted handoff, November 18: CI-passed d377735 is READY at https://i-love-people-c2mef0l08-smooshy.vercel.app. Hosted Alembic 0005, HTTP/deployed API/RLS/conflict and real browser persistence/logout/expiry checks pass; synthetic cleanup is verified and local services are stopped. Draft PR #2 remains open. The user must save the new exact Auth Site URL/reset redirect (AUTH_SETUP.md) and review the new iPhone people/history flows before Phase 2 acceptance. VoiceOver remains a release check. No Phase 3, merge or Production promotion.


Phase 2 accepted, November 18, 2026. The user confirmed the new Auth settings and reported all requested people/history checks pass in iPhone Safari and desktop with no screen, keyboard or functional problems. A disposable hosted browser recovery independently passed the exact new Preview redirect, password replacement, old-password and used-link rejection; cleanup passed without sending email. Together with CI/deployed checks for d377735 at https://i-love-people-c2mef0l08-smooshy.vercel.app, this meets Phase 2 gates. VoiceOver remains untested before private release. Do not begin Phase 3 without a request. No merge or Production promotion.


Phase 3 local implementation, November 18, 2026. Calendar due dates, timing/priority ordering, in-app snooze/dismiss/pause controls and weekly review are implemented. Alembic 0006 adds preferences to the existing forced-RLS people row, with invoker RPC revision checks and atomic meetup-cycle resets. Local source, real database/two-user and browser evidence is recorded in docs/IMPLEMENTATION_STATUS.md. Hosted verification is in progress; no Phase 3 acceptance, Phase 4, merge or Production promotion. VoiceOver and new-screen iPhone review remain unverified.


Phase 3 hosted handoff, November 18, 2026. CI-passed a559aa5 is READY at https://i-love-people-k5cwd4tp3-smooshy.vercel.app (deployment dpl_HhGygzx9uQmEpPFsAw4J4V523Hm7). Both Linux jobs in run 44416468153, hosted Alembic 0006, HTTP/deployed two-user API/RLS/conflict and live browser due/snooze/dismiss/pause/new-meetup/review/persistence/logout/expiry checks pass. Zero synthetic verification accounts remain; temporary access was revoked and its local file removed. Local services are stopped. Draft PR #3 is open. Save the new exact Auth Site URL/reset redirect (AUTH_SETUP.md) and review the new iPhone flows before Phase 3 acceptance. VoiceOver remains a release check. No Phase 4, merge or Production promotion.


Phase 3 usability follow-up, November 19, 2026. The user reports the existing date controls, software keyboard, long names, light/dark, enlarged text and readable errors work correctly, while requesting clearer section selection, action feedback and mobile profile discovery. Added selected navigation with a check mark and matching titles, focused person details with Back preserving list context, and confirmed-success toasts for people/meetup/nudge mutations. Local source/build, browser regressions and the real local account/nudge/recovery journey pass; hosted validation of this revision remains pending. The report does not confirm the Auth URL save or VoiceOver; Phase 3 acceptance and Phase 4 remain unchanged.


Phase 3 usability handoff, November 19, 2026. CI-passed cedb269 is READY at https://i-love-people-kipv1n31u-smooshy.vercel.app, deployment dpl_H5GW5rw39kH7ME8AbK5Ut6jgK4uw. Both Linux jobs in run 44547451534 pass (83 Python, 7 frontend, 35 browser checks plus real local database/Auth/browser). Protected hosted HTTP and actual browser navigation/profile/back/toast/nudge/persistence/logout/expiry checks pass. Temporary hosted user absence and zero synthetic verification accounts are verified; temporary share access was revoked and its file removed. Local services are stopped. Draft PR #3 is updated. The user's prior mobile checks pass by report; the revised navigation/toast/detail interactions need a quick device recheck. Auth URL configuration and VoiceOver remain unconfirmed. No Phase 3 acceptance, Phase 4, merge or Production promotion.


Phase 3 menu follow-up, November 19, 2026. The user requested hiding Your preferences and Account in a side menu and aligning the mobile toast checkmark with its message. Preferences/account controls now live in an on-demand right-side native dialog with Close/Escape/backdrop dismissal and focus return; the library remains mounted and preserves context. Toast icons align with the first message line, including enlarged text. Source/build checks, all 36 browser checks and the real local account/nudge/recovery journey pass; hosted verification of this revision is pending. No backend, schema, dependency or phase-sequencing changes. Auth URL confirmation and VoiceOver remain open.


Phase 3 settings-menu handoff, November 19, 2026. CI-passed 97e40ea is READY at https://i-love-people-pfoktasn6-smooshy.vercel.app, deployment dpl_FpMv9MC2UzDTZzuUqXBfCo9ySJDg. Both Linux jobs in run 44554413689 pass (83 Python/7 frontend/36 browser checks and real local database/Auth/browser). Hosted HTTP and actual browser drawer preferences/appearance/logout, nudge/meetup persistence/expiry and first-line toast-icon alignment pass. Verified zero synthetic verification accounts, revoked the temporary share link and removed its local file; local services are stopped. Draft PR #3 remains open. Revised phone/VoiceOver review and exact Auth URL confirmation remain open; no Phase 3 acceptance, Phase 4, merge or Production promotion.


Phase 3 readiness review, November 19, 2026. The user approved the latest settings-menu/toast UI as looking good, closing the revised UI review by user report. A fresh disposable no-email probe confirms the final 97e40ea Preview reset target is not allowlisted and falls back to the older kipv1n31u Preview; the probe account was deleted and absence verified. The only remaining Phase 3 acceptance item is saving the final exact Site URL/reset redirect in AUTH_SETUP.md and passing the new-origin recovery check. VoiceOver remains a later pre-release check, not an additional Phase 3 blocker. No Phase 3 acceptance, Phase 4, merge or Production promotion yet.


## Phase 3 accepted - November 19, 2026

Phase 3 is accepted for application `97e40ea` at [the protected Preview](https://i-love-people-pfoktasn6-smooshy.vercel.app). The user approves the latest UI and confirms saving the final Auth URLs. An independent disposable hosted Chrome journey verified the exact `/reset-password` redirect, password replacement, old-password rejection and used-link rejection, with login/profile responses 200 and no page errors. No test email was sent. Account deletion and absence passed; zero synthetic verification accounts remain. Temporary protected access was revoked and its local file removed.

Together with [both passing Linux CI jobs](https://github.com/TonyL-dev/I-Love-People/actions/runs/44554413689), hosted API/RLS/browser evidence and the recorded user device/UI review, this closes Phase 3 acceptance. VoiceOver remains untested before private release. Phase 4 has not started; no merge or Production promotion occurred. The application, Alembic 0006 and API contracts are unchanged by this documentation-only closure.

## Phase 4 implementation - November 19, 2026

Home Screen installation, a public-asset service worker, in-memory offline drafts, per-device opt-in and quiet hours, and a bounded Web Push sender are implemented on `codex/phase-4-external-nudges`. Alembic 0007 adds private device and delivery records. Devices can turn off notifications directly or during sign-out. The Cloudflare Worker is a scheduler prototype. Hosted scheduler and closed-app iPhone acceptance are pending. Use [docs/PUSH_SETUP.md](docs/PUSH_SETUP.md) for the verification procedure.

## Phase 4 protected Preview trial — November 21, 2026

The CI-passed application `64bd569` is deployed to the [protected Phase 4 Preview](https://i-love-people-8fi33jomc-smooshy.vercel.app). Alembic 0007 and role isolation are verified on the synthetic Preview database. The private Cloudflare Worker is attached to a five-minute schedule. The scheduler source fix `78fd411` uses manual redirect handling to match the actual Workers runtime. Device acceptance is tracked in docs/IMPLEMENTATION_STATUS.md. Follow docs/PUSH_SETUP.md for the synthetic phone account and trial cleanup.

Hosted scheduling, live closed-page Chrome notification delivery, daily deduplication and browser opt-out passed. The canary and desktop accounts were removed and the synthetic iPhone test remains open.

## Phase 4 accepted — November 22, 2026

Application `64bd569` and scheduler `78fd411` are accepted for the protected Preview demonstrated on November 21–22. The user reports that a scheduled reminder arrived while the iPhone Home Screen app was closed, that tapping it opened the app at sign-in, and that notification permission was then turned off. Sign-in after a closed-app launch follows the existing in-memory session design.

The hosted iPhone device had one successful receipt at 21:05 UTC. At the post-opt-out check its endpoint and encryption keys were cleared, and an authenticated hosted job returned zero checked devices and zero sent. Together with Linux CI, hosted scheduling, Chrome closed-page delivery and Chrome opt-out, this satisfies Phase 4 acceptance. The Cloudflare trial schedule was removed, both Worker secret bindings were cleared, and Vercel rejected its revoked automation credential. The synthetic account and temporary local credentials were removed. The hosted database contained zero trial accounts, push devices and delivery receipts after cleanup. VoiceOver remains a private-release check.

## Phase 5 implementation — November 22, 2026

The settings drawer offers portable JSON backup, review-first restore into an empty library, and delete-all with a current password and typed confirmation. Alembic 0008 keeps recovery writes atomic and caller-scoped. The isolated owner database and stable Production rollout follow [docs/OPERATIONS.md](docs/OPERATIONS.md). Record local, CI, protected Preview and private-release evidence separately in [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

Application `931b522` passed both Linux jobs and the deployed two-account API and Chrome backup drill on the protected Preview. Alembic 0008 and role isolation are verified there. Disposable users and temporary Preview access were removed. The physical VoiceOver check, Production setup and live usage review remain open.

The `91a315f` follow-up keeps destructive controls legible during appearance changes. Both Linux jobs and all 40 browser tests passed. The current protected Preview passed readiness, CSP and the live contrast check.

The user reports the Phase 5 backup, conflict, restore and disposable-account deletion flows passed with VoiceOver on iPhone 16 Pro, iOS 27. [docs/DEVICE_REVIEW.md](docs/DEVICE_REVIEW.md) records the device evidence. Production rollout, owner-email recovery and measured usage remain open.

Private rollout preflight verified Vercel sign-in on the stable Production URL after enabling All Deployments protection. Keep Production credentials separate from Preview and complete the gated migration and smoke checks before promotion. [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) records the current rollout state.

The user approved and Supabase created the separate $0/month Production project in Canada Central. Database availability and empty application state were verified, and Production-only Vercel public Auth settings were added. Complete the [Production Auth steps](docs/AUTH_SETUP.md#phase-5-private-production-setup) and [release workflow gates](docs/OPERATIONS.md#production-migration-and-promotion) before promotion.

Protected `main` now points to reviewed and CI-passed release source `d67997a`. The staged Vercel deployment verifies the Production Auth origin and database connectivity. Public signup and anonymous sign-ins are disabled. GitHub reports a required reviewer and an exact `main` environment branch rule. Migration run `45089722419` is waiting for reviewer approval. The final staged smoke follows successful Alembic migration and precedes promotion.

The user approved the migration and run `45089722419` passed. Production is at Alembic `0008_portable_backups`. The protected staging commit `802f8cf` passed readiness, exact Production CSP, asset and unauthenticated API checks. Verify the signed-in disposable-account staged smoke and cleanup before promotion.

The user reports passing the staged disposable-account meetup smoke and removing the account. Production query results confirmed one confirmed account and zero people and meetups. Vercel promoted the tested `802f8cf` deployment to the protected stable Production URL. Stable HTTP smoke and the dashboard quota review passed. Owner-email recovery and signed-in smoke on the stable origin remain open.

During Production recovery, the user reported generic feedback when reusing the current password. The reset client maps Supabase Auth's `same_password` code to a clear inline message and allows retry on the same form. Verify the local managed Auth regression and the protected release before asking the owner to retry.

The reset fix passed actual local Auth recovery, both Linux jobs and a staged Chrome regression. Vercel promoted the verified build, and its stable protected HTTP checks passed. The owner can retry a real password change and complete the signed-in stable smoke.

The owner reports that the updated password reset works. Confirm the signed-in meetup smoke on the stable Production URL before closing Phase 5.

Phase 5 was accepted November 22, 2026. The owner confirmed successful replacement-password sign-in and the sample meetup journey on the protected stable Production URL. The deployment at acceptance was `dpl_3eVKdtxV7XamHkhTXJ8kTHf4C6z6`. [Release evidence](docs/IMPLEMENTATION_STATUS.md#phase-5-accepted--november-22-2026) records the rollout and cost review.

## Production Web Push — November 22, 2026

The protected stable URL now serves `dpl_3Vp2bU33kNCb4UHKtK8weZMY4D4c` with separate Production VAPID and job credentials. The private Production Worker has its own job and Vercel automation bindings. Staged and stable HTTP smoke, job authorization and an actual five-minute trigger invocation passed. The Preview trigger is disabled. The owner's closed-iPhone check remains open in [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md#production-web-push--november-22-2026). Follow [docs/PUSH_SETUP.md](docs/PUSH_SETUP.md#production) for opt-in, verification and pause.

## Phase 6 named reminders — November 23, 2026

Phase 6 adds a default-off per-device name setting. Alembic `0009_push_names` extends the private device row. The sender reuses Catch up order and includes one name in the encrypted payload when the setting is on. Clearing the option keeps notifications and quiet hours enabled. Source commit `081b9e2` passed both GitHub CI jobs. The protected Preview serves that commit, and the isolated database upgrade and role checks passed. [Implementation status](docs/IMPLEMENTATION_STATUS.md#named-reminders--november-23-2026) records the verification boundaries. Live push and the closed-iPhone check remain open before a Production rollout.

The [Phase 6 live trial](https://i-love-people-5wf9drj1g-smooshy.vercel.app) uses the same source, new Preview-only push secrets, and the five-minute private Preview Worker. Cloudflare recorded a successful automatic run. Closed-page Chrome received the expected name and was unsubscribed. The disposable iPhone account is seeded. Follow [the device checklist and trial cleanup](docs/PUSH_SETUP.md#named-reminder-device-check).

The disposable Preview device's daily receipt was reset twice on request. The user confirmed both named and generic wording on iPhone. Phase 6 Preview acceptance is complete. The Preview Cron Trigger, Worker secrets, temporary access and synthetic account were removed. Three unused branch-scoped Vercel settings remain pending removal. Production review and migration are pending.

Production is at Alembic `0009_push_names`. Staging commit `d43497b` corrects the Auth origin and the [staged build](https://i-love-people-3muyb4m0d-smooshy.vercel.app) passed protected HTTP verification. Signed-in staged smoke and promotion remain pending.

November 24, 2026. The user reported the staged sign-in and meetup checks passed and removed the disposable account. Cleanup was verified and Vercel promoted `dpl_EJSiMUM54XKEg1grwswDgT9hPirv` to protected stable Production. Stable HTTP checks passed. The first scheduled iPhone reminder after promotion remains to be observed.

After an owner-requested daily reset, the scheduled Production sender recorded a successful push at 9:35 a.m. Toronto time with names enabled. The owner confirmed the named reminder on iPhone. Phase 6 is accepted in protected Production.

## Phase 7 roadmap — November 24, 2026

The roadmap covers self-service signup, an animated heart loading indicator, settings success toasts, a searchable timezone dropdown, and toast dismiss alignment. Build and test signup on isolated local and Preview projects. Opening Production registration is a separate rollout. See [Phase 7 acceptance checks](docs/PROJECT.md#phase-7--self-service-signup-and-interface-refinements).

Phase 8 covers [forms, the person view, and reminders](docs/PROJECT.md#phase-8--form-organization-person-view-and-reminders). The [cache baseline](docs/ARCHITECTURE.md#current-caching-and-frontend-state) documents the shipped public assets, private in-memory state and offline behavior.

The [frontend playbook](frontend-playbook/README.md) packages reusable styling, caching, and form patterns for other React projects.

The first form migration covers timezone preferences. [Implementation status](docs/IMPLEMENTATION_STATUS.md#phase-8-form-organization--november-26-2026) records local verification, the protected Preview, and the remaining review.

The remaining Phase 8 implementation uses React Hook Form, compacts the person view, and adds a planned meetup date plus per-person delivery receipts in Alembic `0010_person_reminders`. A plan holds cadence reminders through its local date. Follow the Phase 8 status for local evidence and protected Preview and device gates.

The compact profile starts with Recent meetups collapsed and shows the total count. Expanding it reveals three recent entries and the full history action. Keep edit, deletion and refresh on the shared history query.

The meetup editor asks for discard confirmation only when the draft differs from the opening date or note.

Close and Escape dismiss **Add person** without a confirmation prompt.

Full history lets each month expand independently. Profile actions sit at the top. **Nudge settings** and **Recent meetups** start collapsed.

Phase 8 commit `79385aa` passed both Linux jobs and is on the [protected Preview](https://i-love-people-fdb9uj1ur-smooshy.vercel.app) with Alembic `0010_person_reminders`. Browser, ownership, and closed-page Chrome push checks passed. Follow [the per-person reminder trial](docs/PUSH_SETUP.md#per-person-reminder-trial) for the iPhone review and cleanup.

## Phase 7 implementation — November 24, 2026

Managed email signup, the heart loading indicator, searchable timezone selection, and settings success toasts are implemented on `codex/phase-7-signup`. Local database checks and both Linux CI jobs passed for the Phase 7 review. The protected Preview serves `2ed4f49` with readiness and signup routes verified. Use [Phase 7 Preview setup](docs/AUTH_SETUP.md#phase-7-protected-preview-signup) for sender setup and real-inbox checks. Signup defaults off outside the local test setup. The protected Production release continues to serve Phase 6.

The Phase 7 loading follow-up shows one fullscreen heart spinner during pending browser API and managed Auth requests. The sign-in and signup password fields use a trailing visibility eye. The updated protected Preview serves `2644f5d`. See [implementation status](docs/IMPLEMENTATION_STATUS.md#phase-7-loading-overlay-and-password-control) for verification.

The Phase 7 toast follow-up centers the dismiss X inside its button and preserves alignment with the first text line. See [toast verification](docs/IMPLEMENTATION_STATUS.md#phase-7-toast-dismiss-centering).

The Phase 7 browser now blocks exact repeat names on person saves and backup review, including archived entries. Names are trimmed and compared case-sensitively. See [person-name verification](docs/IMPLEMENTATION_STATUS.md#phase-7-exact-person-name-checks).

## Phase 8 session cache — November 25, 2026

The requested cache uses the approved `@tanstack/react-query@5.108.4` on `codex/phase-8-session-cache`. People and meetup history use a 24-hour freshness window in tab memory. Catch up refreshes at the saved timezone's day boundary. See [implementation status](docs/IMPLEMENTATION_STATUS.md#phase-8-session-cache--november-25-2026) for verification.

The user reports that caching works and all three Preview device checks pass. Proton SMTP delivered a Preview recovery email, the exact redirect was verified, and the user confirmed password reset and sign-in. Real-inbox signup worked after correcting the **Confirm signup** template. The user verified isolation in the app. Local application API checks against hosted Preview Auth and hosted Supabase Data API checks also passed. All temporary accounts and their test person record were removed and absence was verified.

The protected Production release source merged as `488753f` after PR checks, and both exact `main` CI jobs passed. The approved [migration workflow](https://github.com/TonyL-dev/I-Love-People/actions/runs/45708562342) passed at Alembic `0009_push_names`. The owner reported passing the staged signed-in meetup smoke, and synthetic cleanup was verified. Vercel promoted `dpl_EAawwHLQExAg6Ry1ouUKdtcSgjur` to protected Production. Stable HTTP checks passed with Production Auth and signup closed. The owner confirmed sign-in and the reset redirect on stable Production, completing the protected rollout.

## Phase 8 push diagnostics — November 27, 2026

Both protected Preview iPhone attempts returned Apple HTTP 403 `BadJwtToken` on diagnostic build `b078c2f`. [Implementation status](docs/IMPLEMENTATION_STATUS.md#protected-phase-8-preview--november-27-2026) records the scoped reset, successful CI, and the remaining closed-app iPhone test.

Preview build `647d0ee` uses the app's HTTPS origin as its VAPID contact. Apple accepted both reminders using the existing test subscription and signing key. The Preview Worker now targets this build. The owner confirmed both notifications appeared on the iPhone.

The owner confirmed the updated Phase 8 screens still work in iPhone Safari with larger text and VoiceOver. See [device review](docs/DEVICE_REVIEW.md#phase-8-device-review--november-27-2026).

The owner confirmed the remaining reminder checks for planned dates, generic wording, and device opt-out. Phase 8 Preview acceptance is complete. Trial cleanup and the gated Production rollout are pending.

The owner authorized rollout. PR #7 merged as `337c20a`. The Preview trigger, Worker credentials, temporary Vercel access and disposable account were removed. [Phase 8 rollout evidence](docs/IMPLEMENTATION_STATUS.md#phase-8-production-rollout) tracks staged verification and the protected migration.

Both main CI jobs passed and the staging deployment passed protected HTTP checks. The owner confirmed a current backup. [Production migration run 46085262299](https://github.com/TonyL-dev/I-Love-People/actions/runs/46085262299) is waiting for its required reviewer.

The reviewer approved the migration, the workflow passed, and Production is at Alembic `0010_person_reminders`. Post-migration checks passed for the protected staged build. Signed-in staged verification remains open before promotion.

November 29, 2026. The owner reported the signed-in staging test passed and the Production account count returned to its baseline. Vercel promoted the tested build to the protected stable site and live HTTP and Auth configuration checks passed. See [Phase 8 rollout evidence](docs/IMPLEMENTATION_STATUS.md#phase-8-production-rollout).

## Phase 9 mobile meetup actions — December 10, 2026

The person profile and Catch up cards offer scheduling alongside logging. Meetup date controls stay within the dialog, and the snooze button has its own row. Use the loopback-only synthetic account for review and record iPhone Safari evidence separately. See [Phase 9 status](docs/IMPLEMENTATION_STATUS.md#phase-9-mobile-meetup-actions--december-10-2026).

December 14, 2026. The user approved the Phase 9 review and confirmed testing on iPhone Safari. Review branch `codex/phase-9-mobile-meetup-actions` is published and both GitHub Checks jobs passed at `2512ca1`. The protected Preview serves that commit and passed HTTP checks against the isolated Preview database. A disposable login is seeded for the hosted Safari check. See [Phase 9 status](docs/IMPLEMENTATION_STATUS.md#phase-9-mobile-meetup-actions--december-10-2026).

The user approved the protected Phase 9 Preview and authorized Production rollout. The Preview review account was removed. PR #8 merged as `b4a01d9` and both exact-main Checks jobs passed. The staged `1ddaa0d` deployment passed protected HTTP and signed-in browser checks. The disposable Production account and its data were removed and absence was verified. Vercel promoted the tested deployment and stable HTTP and recovery URL checks passed. See [Phase 9 rollout evidence](docs/IMPLEMENTATION_STATUS.md#phase-9-production-staging).

## Phase 10 roadmap - December 18, 2026

Phase 10 source implementation is complete locally, including Alembic `0011_relationship_context`, atomic batch logging, private context and calendar views. Docker and browser loopback access were restored. The local migration and synthetic two-user API/Data API checks passed. See [implementation status](docs/IMPLEMENTATION_STATUS.md#phase-10-implementation---december-18-2026) for browser evidence and remaining release gates.

The four library tabs use a two-by-two grid on phones. Keep both columns equal and center the checkmark and label together on the selected tab. Keep button positions and sizes stable during tab changes.

The signed-in Menu button lives on the right of the brand header. Keep drawer state in the signed-in account and return focus to the header button when the drawer closes.

Phase 10 adds an optional calendar color per person through Alembic `0012_calendar_colors`. Use the same dots in the color picker and calendar. Preserve the color in portable backups and updates that omit the field. Verify the in-app calendar with synthetic same-date plans.

Use the shared required label for mandatory form fields. Retain native or ARIA required semantics and show the red asterisk next to the label.

Keep the People list compact. Each person uses a full-width row with a visible meetup summary and focus return from the profile.

Show all active people in the People tab. The switch below the active list reveals muted archived rows and preserves its state when opening a profile.

Catch up and Weekly review group headings share the card text inset and use the 8 px spacing token above the first card.

Catch up uses divided rows in one surface per reminder group. The person's name opens the profile, and Log meetup and Schedule remain visible on each row.

Weekly review and the Calendar agenda use the same compact row pattern. Keep review reasons and priorities readable, and retain the visible Calendar actions.

The user selected multi-person meetup logging, personal notes and conversation topics, and an upcoming meetup calendar. Follow [Phase 10 scope and acceptance checks](docs/PROJECT.md#phase-10---group-meetups-personal-context-and-upcoming-calendar). Preserve independent history and reminder cycles, use caller-scoped atomic batch writes, keep private context out of notifications, and reuse the existing planned date. The earlier planning session defined scope only; implementation followed above.

December 22, 2026. The protected Phase 10 Preview serves `897b570` with isolated Preview Alembic `0012_calendar_colors`. Both GitHub checks, hosted two-account checks, and phone-width Chrome passed. A disposable account is ready for [iPhone Safari and VoiceOver review](docs/DEVICE_REVIEW.md#phase-10-protected-preview). Remove that account after review. Production rollout remains pending.

The Weekly review spacing follow-up places **Log meetup** beside the person's name, with the reason and reminder status underneath. Priority occupies space only when set. [Preview verification](docs/IMPLEMENTATION_STATUS.md#weekly-review-spacing-follow-up) tracks the updated build.

December 27, 2026. The Phase 10 library clears elapsed plans on refresh after midnight in the account timezone via `0013_expire_meetup_plans`. An eligible plan can be confirmed on its scheduled day. [Plan expiry and push evidence](docs/IMPLEMENTATION_STATUS.md#plan-expiry-and-push-check--december-27-2026)
