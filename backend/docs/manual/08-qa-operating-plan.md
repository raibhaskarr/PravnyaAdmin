# QA Operating Plan

This page defines how Pravnya is tested from two viewpoints:

1. **Business QA** — does the product support the intended care-centre and family workflows?
2. **Browser QA** — can a real person complete those workflows reliably in the deployed web apps?

The plan is deliberately role-based. A feature is not considered complete when one screen works;
the role that creates the data and the role that consumes it must both be verified.

## QA principles

- Test the complete journey: **Superadmin → Tenant Admin → Therapist → Parent**.
- Separate business acceptance from implementation detail. A passing API test does not prove that a
  parent can find or understand the feature.
- Use synthetic, run-scoped data only. Never place real family data, email addresses, recordings,
  photographs, or reports in the test database.
- Test both the happy path and the recovery path: empty state, validation error, expired session,
  failed upload, unavailable AI, unavailable email, and retry.
- Verify every cross-role handoff after a refresh and verify the inverse permission boundary.
- Keep production smoke checks small and non-destructive. Run destructive lifecycle tests in local
  or staging only.

## Test levels and ownership

| Level | Question answered | Runner/location | Owner | Gate |
|---|---|---|---|---|
| Unit/component | Does a function or screen behave in isolation? | Vitest in `frontend/` and `parent-app/` | Developer | PR |
| API/integration | Are rules, persistence, and permissions correct? | Node test runner in `backend/src/` | Developer | PR |
| Browser workflow | Can a role complete the workflow in a real browser? | Playwright in `e2e/` | QA + developer | PR/release |
| Business acceptance | Does the workflow produce the intended outcome for the care team? | Manual scripts in this manual | Product + QA | Beta/release |
| Deployment smoke | Is the deployed stack usable? | `qa/` smoke command + manual smoke path | QA/on-call | Deploy |

## Test environments

### Local and CI

- Resettable database whose name contains `test` or `_ci`.
- Email provider set to the in-memory outbox.
- AI provider set to deterministic test responses.
- Playwright starts the backend, admin app, and parent app on isolated ports.
- Every test creates unique users and records where it writes data.

### Staging

- Disposable tenant and disposable family per run.
- Dedicated reachable mailbox or mailbox alias for verification codes and invitations.
- Realistic media files, but no real child data.
- Real provider checks only when the test explicitly requires them; otherwise use controlled test
  doubles.

### Production

- Run the short smoke path only.
- Do not suspend tenants, revoke real invitations, delete accounts, or upload real family media.
- Use a pre-approved test mailbox and test tenant if email verification must be checked.

## Run data and evidence

Each run receives an identifier such as `QA-20261211-001`. Use it in names, emails, and notes:

| Record | Example |
|---|---|
| Tenant | `QA Centre QA-20261211-001` |
| Tenant Admin | `tenant.admin+QA-20261211-001@test.pravnya` |
| Therapist | `therapist+QA-20261211-001@test.pravnya` |
| Parent | `parent+QA-20261211-001@test.pravnya` |
| Child | `QA Child QA-20261211-001` |

Keep the following evidence for failed or release-critical cases:

- Environment, deployed commit, browser, viewport, tester, and timestamp.
- Case ID and exact role/account used.
- Screenshot or Playwright trace for browser failures.
- API response/log correlation where relevant.
- Test data identifiers, but never passwords or verification codes in the report.
- Whether email, AI, media, and notification providers were real, stubbed, or unavailable.

## Business QA plan

Business cases validate the intended outcome, not just that a button is clickable.

### BIZ-PLAT — Superadmin platform

**Goal:** a platform operator can create and govern tenants and shared platform content without
seeing or mutating private family data unnecessarily.

1. Log in as Superadmin; reject invalid credentials.
2. Create/select a disposable tenant and update its profile/status.
3. Invite Tenant Admin; accept the invitation; confirm the relationship in the tenant record.
4. Suspend and reactivate the disposable tenant in staging.
5. Create or publish a global AAC template, visual schedule template, and home activity guide.
6. Confirm the tenant can use published content and cannot use draft/archived content.
7. Review taxonomy domains, skills, items, disciplines, and modalities.
8. Review or override an AI tagging suggestion where enabled.
9. Review beta-interest and Contact Us submissions.

**Business acceptance:** the operator can onboard and govern a tenant, shared content has a clear
publication state, and tenant/family boundaries remain intact.

### BIZ-TEN — Tenant Admin onboarding

**Goal:** a centre can configure itself and establish a care team for a child.

1. Accept the tenant invitation and complete the business profile.
2. Configure offered disciplines.
3. Invite a lead Therapist and confirm resend/revoke/accept lifecycle.
4. Create or link a synthetic Parent and Child.
5. Assign the Therapist to the child; keep a second Therapist unassigned.
6. Upload or manually enter an IEP and confirm at least one usable goal and goal item.
7. Add centre evidence with outcome, support level, modality, and date.
8. Configure tenant AAC and visual schedule templates.
9. Confirm Viewer can read allowed data but cannot mutate it.

**Business acceptance:** staff can move from an empty tenant to a usable child record with a clear
goal, assigned clinician, and centre context.

### BIZ-THER — Therapist care workflow

**Goal:** a Therapist can prepare and review meaningful home practice for assigned children.

1. Complete the professional profile.
2. Confirm assigned-child visibility and unassigned-child denial.
3. Review the child profile, goals, IEP, logs, activities, growth, and support team.
4. Create/edit/publish a home session; distinguish draft from published state.
5. Create/edit/publish an AAC board.
6. Create/edit/publish a visual schedule with steps and images.
7. Add a session log and goal evidence.
8. Review usage/progress statistics.
9. Draft, edit, and send a progress update when a parent account exists.
10. Review parent questions and the parent's schedule/Companion information where permitted.

**Business acceptance:** a Therapist can prepare content, the parent receives only publishable
content, and the evidence captured by staff is useful for later growth/progress review.

### BIZ-PAR — Parent first use and daily use

**Goal:** a parent can register, understand the product, use either support feature independently,
and contribute useful observations.

1. Register, verify email, consent, create a child, and complete required onboarding.
2. Return to Home after refresh and confirm the correct child context.
3. Open Home, Goals, Growth, Activities, Logs, Profile, and Account.
4. Use an AAC board without creating a visual schedule.
5. Use a visual schedule without creating an AAC board.
6. Complete a home session or activity published by the Therapist.
7. Add text, photo, and voice-note logs where enabled.
8. Review growth evidence and Growth V2/narrative where enabled.
9. Read a progress update, ask Companion a safe question, and manage the weekly schedule.
10. Invite, revoke, or unlink a Therapist from the care team on disposable data.

**Business acceptance:** a parent can reach value without clinical knowledge, AAC and visual
schedules are independent choices, and family input reaches the care team with context.

### BIZ-XROLE — Care-team handoff

Run the same scenario across separate role sessions:

| Producer | Handoff | Receiver | Business outcome |
|---|---|---|---|
| Superadmin | Tenant/global content | Tenant Admin | Centre can use published platform content |
| Tenant Admin | Child, goal, assignment | Therapist | Therapist has the right working context |
| Therapist | Published session/AAC/schedule | Parent | Parent can practice the intended activity |
| Parent | Use/log/evidence | Therapist | Therapist can see home context and progress |
| Therapist | Progress update | Parent | Parent receives readable, relevant feedback |
| Parent | Care-team invitation | Tenant/Therapist | Relationship is pending or active as appropriate |

**Business acceptance:** every handoff is understandable, scoped to the right child, and visible
after a refresh; no role sees data outside its responsibility.

### BIZ-RBAC — Trust and safety boundaries

Verify both navigation and direct URL/API access:

- Parent cannot access another family, tenant routes, or Superadmin routes.
- Therapist cannot access an unassigned child or an unrelated tenant.
- Tenant Admin cannot access or mutate another tenant.
- Viewer cannot mutate tenant data.
- Draft, archived, revoked, expired, suspended, and deleted states behave intentionally.
- Unauthenticated requests return `401`; wrong-role/wrong-scope requests return `403`.

### BIZ-OPS — Reliability and recovery

- Verification email delayed or unavailable: the user sees a clear retry path.
- Invitation expired or already accepted: the user sees the correct next action.
- AI unavailable: the workflow has a deterministic or manual fallback and does not invent data.
- Media upload/transcription fails: the user can retry or save a manual entry.
- Session expires: the user is returned to login without losing unrelated saved data.
- Empty tenant/child/goal/activity states explain the next useful action.

## Browser QA plan

Browser cases should use role-specific projects and stable accessible locators. Each case records
the URL, role, viewport, test data, action, expected UI state, and evidence to capture.

### Browser project coverage

| Project | Browser context | Primary coverage |
|---|---|---|
| `admin-desktop` | Desktop Chrome | Superadmin, Tenant Admin, Therapist, Viewer |
| `parent-mobile` | Pixel 7 emulation | Parent onboarding, Home, AAC, schedules, logs |
| `cross-role-desktop` | Desktop Chrome, two browser pages | Therapist → Parent AAC/session handoff and therapist verification |
| `parent-desktop` | Desktop Chrome | Responsive parent parity and support/debugging |

### Browser case groups

| IDs | Group | Minimum checks |
|---|---|---|
| `BR-AUTH-*` | Authentication | Login, invalid password, logout, session expiry |
| `BR-PLAT-*` | Superadmin | Tenant, taxonomy, templates, manual, submissions |
| `BR-TEN-*` | Tenant Admin | Profile, roster, parent, child, IEP, templates |
| `BR-THER-*` | Therapist | Assignment, goals, logs, AAC, schedules, sessions |
| `BR-PAR-*` | Parent | Signup, verification, onboarding, navigation, profile |
| `BR-MEDIA-*` | Media | Photo, voice, images, missing/failed media |
| `BR-XROLE-*` | Handoff | Published content and cross-role refresh visibility |
| `BR-RBAC-*` | Security | Direct URL and API denial by role/tenant |
| `BR-UX-*` | UX/resilience | Responsive layout, keyboard, empty/loading/error states |

### Browser assertions

Every browser case should assert, as applicable:

- The URL and page heading identify the current role/context.
- The primary action has an accessible name and an observable success state.
- Saved data survives a refresh.
- Loading and error states are readable and recoverable.
- Long names, long goal titles, Hindi labels, missing images, and narrow widths do not break layout.
- No raw IDs, ciphertext, broken image URLs, or unhandled error boundary appears.
- The receiving role sees only data that was intentionally published/shared.

### Browser evidence rules

- Capture screenshots on failure and for each release smoke case.
- Retain Playwright traces on failure.
- For media/AI/email cases, record the provider mode and correlation identifier.
- Do not capture passwords, verification codes, or real personal information.

## Execution phases

### Phase 0 — Foundation

- Confirm local database, test outbox, fake AI, and browser dependencies.
- Create run-scoped test data and cleanup rules.
- Map each business case to a browser or API test.

### Phase 1 — Platform and onboarding

- Superadmin login and tenant lifecycle.
- Tenant invitation and Tenant Admin setup.
- Role/tenant isolation.

### Phase 2 — Care team

- Therapist invitation and assignment.
- Parent registration, verification, and child onboarding.
- Parent/therapist visibility boundaries.

### Phase 3 — Care delivery

- Goals, IEP, logs, evidence, AAC, visual schedules, home sessions, and activities.
- Draft/publish/complete behavior.
- Usage and growth visibility.

### Phase 4 — Communication and recovery

- Progress updates, questions, Companion, schedules, notifications.
- Email, AI, media, session, and empty/error recovery.

### Phase 5 — Release acceptance

- Full BIZ-XROLE journey.
- Browser smoke on the deployed environment.
- Product sign-off on business acceptance and QA sign-off on evidence.

## Exit criteria

A release is ready when:

- All P0 business cases pass.
- Browser smoke passes on the deployed build.
- No open Critical/High security, data-loss, authentication, or tenant-isolation defects remain.
- Every failed test has a triage decision and owner.
- Test data is cleaned up or explicitly retained for a documented reason.
- Product, QA, and engineering agree on any consciously deferred cases.

## Current automation status

The existing Playwright project covers Superadmin login, a broad set of parent-facing flows,
tenant-admin roster setup, role boundaries, and the first executable care-team handoff:

1. Tenant Admin parent/child onboarding and therapist assignment (`BR-TEN-001` through `BR-TEN-003`).
2. Therapist assignment and child workflow through the cross-role handoff.
3. Parent/Therapist cross-role handoff for therapist-created AAC and home sessions (`BR-XROLE-001` through `BR-XROLE-006`).
4. Viewer read-only and therapist direct-route boundaries (`BR-RBAC-001` through `BR-RBAC-003`).
5. Separate-tenant isolation for roster, goals, and IEP APIs (`BR-RBAC-004` through `BR-RBAC-007`).
6. Therapist AI-assisted logging and IEP draft/edit/finalise (`BR-THER-001` through `BR-THER-003`).
7. Superadmin tenant invitation/revocation, status/KYC audit, taxonomy and home-guide access (`BR-PLAT-001` through `BR-PLAT-003`).
8. Therapist share → parent open → IEP read receipt (`BR-XROLE-007` through `BR-XROLE-009`).
9. AI provider retry and microphone-permission recovery (`BR-MEDIA-001` through `BR-MEDIA-003`).
10. Parent/admin narrow-layout, overflow, and keyboard navigation checks (`BR-UX-001` through `BR-UX-006`).
11. Therapist schedule photo upload failure, picker preservation, retry, and publish (`BR-MEDIA-004`).
12. Parent/admin accessible-name checks and keyboard focus on primary surfaces (`BR-UX-007` through `BR-UX-010`).
13. Axe WCAG A/AA audits across public/admin route matrices and parent app states (`BR-UX-011` through `BR-UX-014`).
14. Parent desktop parity for the complete parent browser suite.

Release smoke and staging business acceptance are documented in `qa/staging-release-smoke.md`.
The non-destructive shell smoke is runnable from CI or a release workstation; role-specific
acceptance still requires a disposable staging tenant and reachable test mailbox.

The `qa/` project is the entry point for running the suites and tracking this plan; implementation
tests continue to live in `e2e/tests/` so they use the existing isolated Playwright stack.
