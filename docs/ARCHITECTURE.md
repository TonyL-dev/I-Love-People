# Proposed architecture

The person profile and Catch up cards open the same Phase 9 schedule dialog. It uses the existing revision-checked person update and refreshes the shared people query. Person detail editing omits the scheduled date. The schedule dialog sends that field explicitly and uses `null` when clearing it.

Updated November 22, 2026. This describes the architecture through Phase 5 portable recovery and the target private release. Verification is tracked in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Imported architecture history is retained in reference/ARCHITECTURE.md.

## Phase 10 architecture - December 18, 2026

The [Phase 10 scope](PROJECT.md#phase-10---group-meetups-personal-context-and-upcoming-calendar) preserves the existing per-person meetup model. A bounded group-create service validates the date and participants and calls a caller-scoped repository transaction with a durable idempotency receipt. All participants receive independent entries or none do. Keep existing latest-meetup and reminder-cycle rules. Calendar plans derive from `next_scheduled_on`; confirming a plan requires matching its expected date/revision and completing/clearing it atomically with idempotency.

Profile context uses bounded `personal_note` and validated `conversation_topics` fields on the existing forced-RLS people row. A dedicated revision-checked context RPC and read endpoint keep these fields out of regular people-list responses. Both sections load on demand through session-owned queries keyed by person and revision. The atomic batch RPC uses the backup lock, parent row locks, and an owned receipt anchored to a participant, so person/account deletion cascades it. The receipt stores a digest and count, not note text. Calendar views derive an agenda from owned people and the account's local date. Mutations invalidate affected people/history; context is refreshed by revision and removed on deletion or library restore. No new calendar store, scheduler or external calendar connection is introduced.

Alembic `0011_relationship_context` adds fields, bounded topic validation, receipts and invoker RPCs. New backup RPCs include context while version 1 accepts optional fields for older files. An older application cannot restore the extended backup; use Phase 10 for that file. Existing delete-all cascades receipts. Local migration, concurrent batch retry, and two-user API and Data API isolation passed on loopback Supabase.

The library navigation uses two equal CSS columns at phone widths. Its existing resize observer accounts for the grid height when scrolling a profile heading below the sticky navigation.

The signed-in account renders its Menu button into the shared brand header with a React portal. The settings drawer and its state stay inside the signed-in account lifecycle.

Catch up and Weekly review share `DueList`. The heading and card text use the same leading inset at each breakpoint. Both use a shared surface per reminder group and reuse the existing profile and logging handlers. Weekly review positions the logging action beside the profile link and uses the available width for reminder details underneath. The Calendar agenda uses the same row styles with its existing date-selection and plan handlers.

Alembic `0012_calendar_colors` adds a nullable palette value to the owner-scoped person row. Create and edit use the existing journal RPC, which keeps the value when an edit omits it. The Calendar derives its dots from the same signed-in people query as the agenda. The color picker uses those same visual tokens and saves through the person form. Portable backup RPCs round-trip the value, with null for older files.

Required fields use a shared label with a decorative asterisk and keep their existing native or custom required semantics.

The compact People list partitions the signed-in people query into active and archived rows. The archive switch controls the second list and stays in memory while a profile is open. Each row retains the profile opener identity for keyboard focus return.

The protected Phase 10 Preview uses the isolated Preview Auth and database at Alembic `0012_calendar_colors`. The deployed API and Supabase Data API passed cross-account checks for private context, group receipts and calendar colors. [Hosted evidence](IMPLEMENTATION_STATUS.md#phase-10-protected-preview--december-22-2026)

Alembic `0013_expire_meetup_plans` adds an invoker function that clears the caller's expired dates in one update with revision increments. The library calls it when a dated read contains expired plans. The existing account-day query key refreshes across midnight and on return to the app. The push sender already permits cadence reminders after the scheduled day.

## Implemented foundation

The repository contains strict React/TypeScript, FastAPI, generated OpenAPI contracts, Alembic and a Vercel entrypoint. `/design` uses synthetic fixtures. Root/login, forgotten-password, reset-password and private account-preference screens use managed Supabase Auth. Only appearance is persisted in browser storage; access tokens, account state and drafts stay in tab memory. Refresh tokens are discarded. There are no external fonts/assets or telemetry.

`/api/auth/config` exposes only the validated provider URL, public key and password guidance. `/api/profile` follows router → AuthService/ProfileService → repositories. JWT verification restricts algorithms, issuer, audience, expiry, subject and session ID using provider JWKS. Current provider identity and a server-only read of Auth session/account state must also succeed; outages fail closed. The app never modifies managed Auth tables or stores passwords.

Profile repositories use the caller's verified bearer token and public key through the Data API. Alembic revisions `0002_profiles` and `0003_profile_timezone` add one profile per Auth user, forced owner RLS and timezone validation for API and direct Data API writes. A private no-argument SECURITY DEFINER function with empty search path checks only the calling JWT's active session/account, closing the direct Data API post-logout window. Execution is granted only to authenticated users. Other application data queries never use the privileged SQL credential.

The typed REST adapter delegates credential verification/reset to managed Auth and strips recovery credentials from the URL before rendering or account requests. Expiry, account changes and logout unmount private state and abort reads. Global logout clears local credentials even if offline and reports server revocation as unconfirmed when it fails. Bounded requests, generic errors and no-store avoid exposing provider details. There is no private offline cache.

The implemented request path is `/api/health` or `/api/ready` → health router → HealthService → HealthRepository. Liveness reads no data. Readiness delegates `SELECT 1` to DatabaseHealthRepository, returns a generic 503 on failure, and exposes no credentials. The readiness repository's database credential is server-only and scoped to this infrastructure probe, not a future application-data access path. Future people/meetup repositories must use verified user-scoped credentials as specified below. API responses use `no-store`; the local API runner disables access logging.

`contracts/openapi.json` and `frontend/src/api/schema.d.ts` are generated together and checked for drift. The frontend health client uses the generated response shape and validates the received response. Vite proxies `/api` to loopback Python during development. `vercel.json` proposes separate API and SPA rewrites plus security headers; hosted behavior remains unverified.

Alembic has an empty foundation revision and an isolated `ilp_migrations` version schema. It does not manage Supabase Auth tables. Supabase CLI 3.2.0 configuration disables public signup, anonymous access, analytics, and CLI application migrations/seeds, and enables local email capture. The disposable two-user Auth smoke and baseline migration have now run against Docker successfully. `scripts/tasks.py db-check` obtains local CLI credentials only in process memory, verifies the migration twice, checks real database-backed readiness and metadata isolation, exercises captured recovery links, and removes its temporary accounts/messages.

`scripts/local_services.py` detects standard Docker installation paths and suppresses credential-bearing CLI output. It requests a dedicated network with a loopback-binding option. Docker Desktop still reported all-interface published ports with that option set, so effective host binding remains a measured limitation. The stack is stopped after checks and contains no personal data. The CI definition now includes the same local-database integration sequence; hosted execution is still unverified.

Shared UI components, page-specific synthetic views, semantic CSS tokens, native dialogs, draft/discard behavior, responsive navigation, and a component reference are implemented. Authentication, ownership/RLS, persistent CRUD, reminder rules, and backup/push services remain future domains. Fixture dates and groups are not production business logic.

## Request flow

The browser loads a React/Vite/TypeScript application from Vercel. It signs in through Supabase Auth and holds its session in memory. Requests to the same-origin /api route include the access token. FastAPI verifies the token and checks current account/session validity before dispatching to owner-scoped services and repositories. Repositories use Supabase's Data API with the publishable key and the verified user's token so PostgreSQL RLS runs as that user.

Database writes and business operations pass through the API. RLS also protects direct Data API requests, since the publishable key is public. Tables need owner checks, WITH CHECK write policies, constrained fields, and owner-valid parent relationships regardless of which entry point receives a request. Use constrained SQL functions for atomic multi-row operations, with invoker permissions and RLS, called exclusively from repositories.

Alembic uses a separate migration credential in trusted environments. Runtime requests use user-scoped credentials. Administrative account provisioning and eventual push scheduling require narrowly scoped server operations. Keep their credentials out of browser code and ordinary request handling.

## Domains and contracts

The frontend will centralize semantic design tokens and accessible shared components following [DESIGN_STANDARDS.md](DESIGN_STANDARDS.md). Layout and theme choices belong to presentation. Domain services own meetup and reminder rules. Phase 0 also establishes local Supabase services for real authentication/database integration tests, with hosted behavior verified separately.

- auth handles identity verification and account/session checks through Supabase Auth.
- people owns names, priority, cadence, archive state, and person lifecycle.
- meetups owns completed dates and optional notes, with owner-valid person references.
- reminders derives eligibility and owns snooze, pause, and eventual delivery records.
- privacy owns account-data export, restore, and deletion orchestration.

Each implemented domain has HTTP routers, business services, and data repositories. Infrastructure owns configuration and clients. Services return typed data, repositories return detached DTOs, and routers translate outcomes into HTTP responses. Generate the frontend contract from FastAPI's OpenAPI schema. Validate all input independently of the UI.

## Planned data model

| Entity | Essential fields and constraints |
| --- | --- |
| profiles | Auth user ID, timezone, timestamps; one owned profile per account |
| people | UUID, owner ID, name, nullable priority, cadence unit/count, archive state, revision |
| meetups | UUID, owner ID, person ID, completed calendar date, optional note, request ID, revision |
| reminder_preferences | Owner/person association, nullable snooze date, dismissed date, pause state |
| push_subscriptions | Future owner/device endpoint and encryption keys, enabled state |
| reminder_deliveries | Future unique owner/person/device/due-cycle key, lease, status, retry metadata |

Foreign keys enforce owner-consistent relationships. Index owner/person/date lookups. Bound text lengths and cadence counts. Use transactions for dependent changes, unique constraints for idempotency keys, and optimistic revisions for conflicting edits. Derive last seen and due dates from authoritative records instead of independently editable copies.

## Authentication and browser security

Supabase stores password hashes and handles credential verification/reset. Application models store the Auth user identifier. Initial account creation is administrative with public signup disabled. Establish a tested recovery channel for the owner's email. Apply a password policy and rate limits, generic login errors, allowlisted reset destinations, HTTPS, CSP, and no-store responses for private APIs.

FastAPI validates JWT signature, configured issuer/audience/algorithm, expiry, and current Auth account/session state. Fail closed if validation is unavailable. Verify provider logout semantics during implementation, including previously issued access tokens, and add a server revocation check if provider validation does not reject them. Initial memory-only sessions require a fresh login on reload. Clear application caches and subscriptions on identity changes. Persistent login is a future deliberate decision.

## Deployment and operations

Propose Vercel Hobby for the static website and Python API plus Supabase Free for Auth/PostgreSQL. Prove same-origin routing in Phase 0, using explicit rewrites if separate frontend/API projects are necessary. Use the provider address and TLS. Python functions are stateless with bounded request execution. Store durable data in PostgreSQL. Background loops and in-process timers cannot provide scheduled reminders across restarts.

GitHub Actions runs checks on Linux. Trusted deployment jobs run only after successful checks, serialize schema migrations, and promote a compatible release. Preview environments use isolated synthetic data and explicitly configured auth redirect URLs. Fork builds have no production secrets. Keep migrations backward compatible during rollout and document code rollback separately from database recovery.

In Phase 4, select a durable scheduler only after verifying free quotas and real Web Push library compatibility. An external trigger must authenticate to a bounded job endpoint. Delivery records, leases, revalidation, and retries survive invocation restarts. In-app due lists remain usable before external delivery exists.

Supabase Free can pause on inactivity. Plan for recovery and manual portable exports. Private records are available online after authentication. A later service worker caches only public assets. Browser offline editing and synchronization require a separate design.

Official platform references and cost caveats are recorded in PROJECT.md. Runtime authentication and RLS pass local integration checks. Hosted Phase 1, restore and iPhone push delivery remain unverified.


Documentation organization uses docs/ for active specifications and reference/ for imported historical material. The repository-root AGENTS.md points to these specifications.

Interface planning is recorded in [INTERACTION_SPEC.md](INTERACTION_SPEC.md). Its conversation preview uses synthetic browser-memory state and simulated account/push/backup actions. It introduces no application runtime, provider connection, storage architecture, or change to the React/TypeScript and Python boundaries above.


## Verified foundation and current Phase 1 boundary — November 18, 2026

Docker publications are explicitly bound to 127.0.0.1 before container creation by a project-scoped adapter and checked on start/status. Synthetic startup/restart, database/Auth checks and host loopback/non-loopback probes pass. `scripts/hosted_smoke.py` verifies HTTPS headers, assets, SPA/API routing, no-store and database readiness; mock transports only test the checker.

The isolated Supabase Free project `i-love-people-preview` (`efuixughigoyyyflyelm`) is in Smooshy, Canada Central. The Session pooler SSL database URL is ignored locally and stored only as a sensitive Vercel Preview setting. Alembic baseline and readiness passed on protected Preview `https://i-love-people-9xnbgkdx9-smooshy.vercel.app` for CI-passed `34305ba`. Node 24 is configured. Production was not promoted. Deployment Protection remains enabled; authenticated Vercel fetch verified the request path without weakening protection.

Phase 1 source passes real local Auth/browser recovery and API/RLS ownership/revocation checks. Its hosted migrations and runtime settings are not yet applied, and hosted Auth setup is pending in AUTH_SETUP.md. The admin test key is excluded from the application runtime. Real-device Phase 0 Safari results are user-reported; VoiceOver is untested.

Phase 1 handoff, November 18: local review branch `codex/phase-1-login-privacy` is not published. The connected GitHub integration rejected tree publication with HTTP 403 (Resource not accessible by integration), so current-source hosted CI is pending. Supabase setup and owner-email recovery in AUTH_SETUP.md remain required. Local verification passed; hosted Phase 1 acceptance is not claimed.

Hosted Auth follow-up, November 18: Alembic through 0003_profile_timezone is applied on the isolated Preview. Current source via local ASGI plus actual hosted Auth/Data API passes identity/RLS/revocation tests. JWT verification allows five seconds of clock skew, with future/expired-token regressions. Vercel Preview-only public URL/key and production-mode validation settings are stored; the admin test key remains local. Phase 1 Vercel deployment and actual owner-email recovery remain unverified because GitHub publication is blocked.

GitHub follow-up, November 18: user reconnection restored connector writes; a tree-write probe passed. Publishing the review branch and verifying CI/Preview are in progress. No Phase 1 acceptance is inferred before those and owner-email recovery pass.

Protected Preview integration, November 18: commit c031afa passed GitHub CI run 44340365242, including both Linux jobs. Live smoke found an injected Vercel feedback script; Preview Feedback was disabled and the same source rebuilt. HTTP/deployed two-user API/RLS checks then passed, but browser login exposed that credentials=omit blocked the hosting protection cookie. Same-origin API/config/health requests now retain only same-origin cookies; cross-origin Supabase requests continue to omit cookies. Application authentication still requires the verified bearer token. A protected-cookie browser regression passes locally. The fix is being published and reverified; earlier Preview URLs are not the final recovery target. Owner-email recovery and device evidence remain pending.

Current protected runtime, November 18: https://i-love-people-o73m6xnlh-smooshy.vercel.app runs CI-passed e60a47f. Same-origin API/config/health fetches include same-origin hosting cookies so Vercel protection works; managed Supabase calls continue to omit cookies. The API still requires and verifies bearer identity independently. Preview Feedback is disabled to prevent external toolbar injection. Actual deployed API/RLS and browser checks pass, with synthetic cleanup. Owner-email recovery and new-screen real-device evidence remain pending.

Phase 1 accepted, November 18: managed hosted recovery now passes through the verified exact Preview redirect, password replacement, old-password and used-link rejection in a disposable Chrome journey. Real owner email delivery and iPhone account flows pass by user report. This closes Phase 1 runtime acceptance without changing the architecture, managed Auth ownership, memory-only tokens or Production. VoiceOver remains a release check.


## Phase 2 implementation — November 18, 2026

`/api/people`, `/api/people/{id}/meetups` and `/api/meetups/{id}` follow router → PeopleService → PeopleRepository. The repository uses only the verified caller token and public provider key. Reads page through records; last seen selects the latest surviving meetup. The account timezone is read through the existing profile repository before completed-date validation.

Alembic `0004_people_meetups` creates people, meetups and request receipts with forced owner/session RLS, owner-consistent composite foreign keys, indexes and UTC audit timestamps. A database trigger also rejects future dates in the saved account timezone and enforces immutable identities, parents and revision increments. The invoker `journal_write` RPC locks affected rows, compares revisions and cascades person deletion transactionally. An account/request advisory lock serializes duplicate meetup creation; changed payloads return conflict. Receipts hold a payload fingerprint and response; editing/deleting a meetup scrubs its original response and later retries conflict. Deleting a person cascades receipts too.

The private account screen mounts the people list, profile, editors and confirmations. All personal state remains in memory and is discarded on session change. Meetup retries retain their exact request key/payload after ambiguous failures. No reminders or Phase 3 calculations are implemented. Hosted Phase 2 rollout is pending; Phase 1 remains the accepted deployed version.


Phase 2 cleanup verification: receipt scrubbing runs only for the calling owner. Managed Auth account deletion cascades all owned rows and receipts without running owner-only receipt updates as the provider Auth role. The live browser fixture cleanup verifies this path with an account containing people and meetup history. Private account grid tracks also allow shrinking and long-text wrapping at 200% text size.


Phase 2 hosted conflict adapter: Alembic 0005 changes only deliberately raised revision/request conflicts to PostgREST PT409. This preserves invoker permissions, ownership, row locks and request receipts while avoiding hosted retries of serialization errors. Real database serialization failures retain their original meaning.


Current Phase 2 runtime: CI-passed d377735 on protected Preview https://i-love-people-c2mef0l08-smooshy.vercel.app, Alembic 0005. Deployed browser/API/Data API checks verify the documented path, including explicit conflicts and account cleanup. Exact Auth URL configuration and new iPhone evidence remain pending; see IMPLEMENTATION_STATUS.md and AUTH_SETUP.md.


Phase 2 acceptance confirmation, November 18: the new exact Auth redirect now passes independent hosted browser recovery and the user reports the people/history iPhone and desktop journeys pass. The accepted architecture remains caller-scoped repositories, forced owner/session RLS, Alembic migrations, exact dates and explicit PT409 conflicts. No architectural or runtime code change accompanies closure; see IMPLEMENTATION_STATUS.md for evidence.


## Phase 3 due dates and in-app nudges - November 18, 2026

`people/due.py` derives calendar due dates from the latest surviving meetup and explicit cadence on each authenticated people read. Days/weeks use calendar arithmetic; months clamp to the target month's last day. The saved IANA timezone determines today. Timing groups use the original due date; snooze independently sets the next eligible date. Sorting uses timing, private priority (unranked last), due date, case-folded name and UUID. No process timer or stored due-date copy determines server eligibility.

Alembic `0006_in_app_nudges` puts pause, snooze and dismissal on the existing forced-RLS owner/session-protected people row. `/api/people/{id}/nudge` follows router, PeopleService and caller-scoped PeopleRepository to SECURITY INVOKER `nudge_write`. It locks the owned row, checks revision and validates dates in the saved timezone. The API returns a freshly derived person so the UI applies the confirmed revision before enabling another action.

Meetup triggers serialize parent changes and clear snooze/dismiss when the latest date advances or the final meetup is removed. Backdates, same-date additions and note-only edits preserve the cycle. Other edits/deletes recalculate from surviving history; pause remains independent. Meetup date mutations increment the parent revision, making stale person/cadence/nudge writes conflict. The tab refreshes each minute and on focus/timezone change. Catch up, People and Weekly review share existing editors and semantic tokens; private state stays in memory. No external delivery is implemented.


Phase 3 hosted runtime, November 18: CI-passed `a559aa5`, Alembic `0006_in_app_nudges`, protected Preview https://i-love-people-k5cwd4tp3-smooshy.vercel.app, deployment `dpl_HhGygzx9uQmEpPFsAw4J4V523Hm7`. Real deployed API/Data API and browser journeys confirm the described path, including explicit conflicts, durable preferences, cycle resets, logout/expiry and cleanup. Deployment Protection remains enabled and Preview Feedback remains disabled. No runtime keys, dependencies or Production settings changed. Exact recovery URL configuration and device evidence remain pending in AUTH_SETUP.md and DEVICE_REVIEW.md.


## Phase 3 navigation and feedback follow-up - November 19, 2026

The library keeps a clearly selected, sticky navigation row and matching section title. Opening a person replaces the list with detail content, moves keyboard focus to the name, and scrolls the detail section below the navigation. Back preserves search/archive settings and returns focus to the initiating row. Navigation to another section closes the previous profile. Navigation height is observed for enlarged-text scroll clearance.

A shared `Toast` presents confirmed mutation results in a polite status region without moving focus. Notifications remain only in account component memory, replace the previous message, offer an accessible dismiss button and expire after seven idle seconds, pausing on hover/focus. Failed requests retain inline errors and never emit success. People, meetup and nudge writes keep the same API/authentication/database paths; there is no schema or contract change.


November 19 usability runtime: `cedb269` at https://i-love-people-kipv1n31u-smooshy.vercel.app, protected Preview `dpl_H5GW5rw39kH7ME8AbK5Ut6jgK4uw`. Hosted browser checks confirm the focused detail/Back and mutation-toast path; HTTP/assets/security/readiness checks pass. This revision changes presentation and verification only; API contracts, Alembic 0006 and ownership boundaries are unchanged.


## Settings drawer and inline toast icon - November 19, 2026

The authenticated account screen keeps preferences, signed-in identity, recovery link and sign-out controls in a right-side native `Dialog`, opened by Menu. The library stays mounted beneath its modal/inert layer, preserving selection, filtered search and drafts. Opening focuses Close to avoid summoning the mobile keyboard. Close, Escape or backdrop dismissal restores the opener and cancels an unsubmitted logout confirmation. Timezone drafts stay in parent component memory; saving and Auth operations keep their existing clients and verified APIs. Account validation errors appear in the active context, and saved-timezone feedback is inside the drawer.

`Dialog` adds optional styling, ID, initial-focus and backdrop-dismiss behavior while keeping existing form defaults. Toast message content groups the success icon beside the first text line; its dismiss control remains separate. Text enlargement keeps semantic colors and seven-second hover/focus-paused lifetime. No data/API/schema or credential changes.


Settings-menu runtime: `97e40ea` at https://i-love-people-pfoktasn6-smooshy.vercel.app, Git-built protected Preview `dpl_FpMv9MC2UzDTZzuUqXBfCo9ySJDg`. Real hosted browser operations confirm the drawer uses the same saved-profile and managed Auth paths, keeps library context, and renders the toast icon beside the first message line. Alembic remains at 0006 with no API or ownership-boundary changes.


Readiness review, November 19: latest UI approval is user-reported; the accepted runtime boundaries and application 97e40ea are unchanged. A fresh no-email Auth redirect probe still falls back from the final Preview to the older kipv1n31u origin. Final provider URL configuration and new-origin recovery verification remain open; no runtime or schema change accompanies this status review.


Phase 3 acceptance, November 19: the user confirmed final Auth URL configuration and approved the UI. Independent hosted Chrome recovery now reaches the exact pfoktasn6 `/reset-password` target and passes password replacement, old-password and used-link rejection. Runtime remains 97e40ea on the protected Preview, Alembic 0006 and existing ownership/Auth boundaries; no architecture change. VoiceOver remains a pre-release check; Phase 4, merge and Production promotion have not occurred.

## Phase 4 notification architecture - November 19, 2026

The build emits a same-origin service worker with an allowlist of hashed JavaScript and CSS. Navigations go to the network and fall back to a plain offline page. Account requests and personal state stay in online API responses and component memory. Clicking a notification focuses or opens the normal account entry point.

FastAPI derives ownership from the verified account for every subscription operation. The privileged database connection is confined to the repository. Alembic 0007 stores device data and delivery receipts in `ilp_private` with forced RLS and explicit client-grant revocation. Account deletion cascades to device records and receipts. An unsubscribe clears credentials, retains a hash for idempotency, and removes inactive records after 30 days. Provider 404/410 clears credentials and the hash. The API gives the browser only its settings and the VAPID public key.

The job bearer is separate from user authentication. Each invocation considers up to four devices and commits a unique per-subscription, local-date receipt and two-minute lease before attempting delivery. It rechecks the current timezone, quiet window, enabled device and due/eligible people using the shared calendar calculation. The device lock serializes a send with a committed opt-out. TLS egress is restricted to supported push hosts and redirects are disabled. The adapter uses aes128gcm and VAPID, with a short provider TTL capped before quiet hours and date changes. Transient responses can retry after 30 minutes, to three attempts. Receipts retain a result class and attempt count for 30 days. Provider acceptance followed by a timeout or process loss can produce a repeated send. The stable notification tag and click route avoid duplicate UI entries or journal writes. A provider may still deliver a message accepted immediately before a later eligibility change.

### Protected scheduler trial — November 21, 2026

During the Preview trial, Cloudflare held a Preview-only job bearer and temporary Vercel project automation credential as secret bindings. The Worker targeted the exact deployment origin and had both public and preview URLs disabled. Cloudflare required initial account-level `workers.dev` setup before attaching the Cron Trigger.

### Trial closure — November 22, 2026

The recorded iPhone receipt and subsequent ineligible device state completed the protected trial. Cloudflare Cron Triggers and both trial Worker secret bindings were removed. Vercel Deployment Protection rejected the revoked automation credential. The synthetic account, device and receipt rows were cleaned up. [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) records the evidence.

A separate private Production Worker calls the stable origin every five minutes. It uses a Production-only job bearer and a dedicated Vercel project automation credential. Production subscriptions use their own VAPID key. The Vercel hosting gate and the app's own job and user authorization checks remain active. [PUSH_SETUP.md](PUSH_SETUP.md) records the deployment and pause procedures.

Phase 6 adds a default-off device preference in Alembic `0009_push_names`. The sender reads a name only for an opted-in device and rechecks eligibility and the preference under the same device lock used for delivery. It takes the first eligible person in Catch up order and includes only their name in the encrypted payload. The service worker renders plain text with a generic fallback for older or invalid payloads. Turning off a subscription clears its preference.

Saving the option off keeps the subscription and quiet hours intact. The next eligible reminder uses generic wording.

The Phase 6 trial used the isolated Preview database and branch-scoped push settings. Its private Cloudflare Worker targeted the exact tested Preview deployment. The trial schedule has been removed.

## Phase 5 portable recovery — November 22, 2026

The privacy router bounds upload bodies and redacts validation errors. Services validate version, identifiers, parent links and dates, and bind restore confirmation to the normalized backup and the destination. The privacy repository uses the caller's verified Supabase bearer token. An invoker RPC reads one export snapshot and a separate invoker RPC repeats the empty-destination check under an account lock before restoring. Existing journal, reminder and direct Data API writes share that lock. Portable IDs are translated to new account-owned rows. Reminder overrides are applied after meetup inserts reset cycles.

Delete-all issues a one-use database challenge and obtains a new managed password session for the same verified account. The deletion transaction checks that the password-authenticated session was created after the challenge and consumes it atomically. A narrow private database helper clears only the caller's profile and push registrations and their receipts. Owned people, history and idempotency receipts are deleted through caller-scoped RLS and cascades. The API revokes the new password session after use. The original sign-in stays available. Alembic serializes migrations with a database session lock.

## Timezone preferences form

The [frontend playbook](../frontend-playbook/README.md) extracts reusable examples from the account form, session cache, and design tokens.

React Hook Form tracks the selected IANA timezone ID and the save lifecycle. The combobox keeps the filter text local and opens with all supported options. Choosing a match updates the form. Saving uses the existing profile request and refreshes the cached profile and affected People queries after success.

## Phase 7 signup and settings boundaries

Supabase Auth owns registration and email confirmation. The server advertises the default-off `ILP_SIGNUP_ENABLED` setting through the no-store public Auth config. Supabase controls actual signup and confirmation policy. The confirmation template uses the configured Site URL and puts the single-use token hash in the fragment. The app strips it before rendering, submits it to Supabase on an explicit confirmation action, and discards the provider session. Password sign-in establishes the existing memory-only application session. The private APIs and reminder job retain their existing authorization boundaries.

The browser's API and managed Auth clients count pending requests until the response body is processed or the request fails. React uses that state to open one native modal above the page and any drawer while at least one request is active. The signed-in account view owns success feedback. While the settings drawer is open, the toast lives inside the native modal so it stays visible and operable in the browser's top layer. The timezone selector searches browser-supported IANA IDs and retains the saved ID as an option. It submits through the existing profile API, which validates the ID for date and reminder calculations.

The toast's CSS centers the dismiss icon within the shared button and aligns the first line of text with that button. This layout applies in the account drawer and in the library.

The person editor checks the unfiltered library in tab memory before sending a save. The backup picker checks names within the file before requesting a restore preview. Name uniqueness is a browser rule. The API and database still identify records by ID.

## Current caching and frontend state

The production service worker precaches build-versioned JavaScript and CSS and removes superseded caches when a new worker activates. It fetches page navigations from the network and supplies a generic offline page if that request fails. API traffic and cross-origin Auth traffic bypass the worker. Vercel can serve the static app shell and bundles from its CDN. The browser revalidates HTML and the service worker, and API responses use `Cache-Control: no-store`.

The signed-in session owns one in-memory TanStack Query cache. People queries use the saved timezone and calendar day as part of their key. Meetup history is keyed by person ID. Both reads use a 24-hour freshness window. Profile and notification settings are session-scoped and update after confirmed saves. A timezone-aware timer switches the People query at local midnight while the tab is visible and checks the date again on return. Refresh actions and relevant confirmed mutations revalidate the affected queries.

Sign-out and expiry clear the query cache, and a reload starts a fresh session. Local storage holds the appearance preference. Cold offline access still shows the generic app state. Authorization, backup export, restore review and confirmation, and delete-all use live request paths. [Vercel cache-control headers](https://vercel.com/docs/caching/cache-control-headers)

## Phase 8 plans and per-person reminders

Alembic `0010_person_reminders` adds the optional plan date to the owned people row and extends the existing revision-checked invoker RPC. An older edit payload that omits the field preserves the plan. The client sends an explicit null when clearing it. Backup export and restore carry the plan through the existing ownership boundary.

Catch up and the sender use the saved timezone to hold cadence reminders through an active planned date. The compact profile groups the latest completed meetup, plan, priority, and cadence. People edits refresh the session's People query, while completed meetup writes also refresh that person's history.

The private sender claims per-device, per-person, per-local-day receipts. Each send rechecks current eligibility, quiet hours and name preference under the device lock. An opaque tag distinguishes different people at the push provider and in the service worker while collapsing retry copies for the same receipt. The sender checks up to four devices and claims up to four deliveries per run. Browser clients with the older worker need the updated worker to display separate notifications.

On a send failure, server logs identify request preparation, connection failure, or the provider's HTTP status. Apple responses can also report a documented reason code. Logs omit the subscription, credentials, notification content, exception messages, and raw provider responses.

VAPID supports a mail contact or HTTPS origin. The Preview and Production signing keys remain separate. The token audience is the push provider's origin.

React Hook Form owns interactive form values and submit state. Managed Auth remains responsible for credentials. Confirmation dialogs, navigation, and browser push permission remain ordinary component state and browser interactions.

The compact profile and month-by-month history read from the same per-person meetup query. The presentation groups completed dates by calendar month and renders entries for each open month. Expansion state stays with the open profile. Edit, deletion and manual refresh continue through the existing history query and journal paths. The profile's collapsed nudge disclosure owns the current reminder summary and controls.

The meetup editor uses the form's opening date and note as the baseline for discard confirmation.

Local development can point the Auth API at an explicit alternate IPv4 loopback port when Windows reserves the default port. Production Auth still requires HTTPS.

The per-person push trial used the isolated Preview database, a branch-scoped signing key and job credential, and the private Preview Worker pointed at the exact tested deployment. The private Worker has no active trigger or job credential after trial cleanup.
