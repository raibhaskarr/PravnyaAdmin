# End-to-End Test Plan

This is the human-run release checklist for the complete Pravnya application. It starts at the
platform level and follows one care journey through **Superadmin → Tenant Admin → Therapist →
Parent**. Run it against a disposable test tenant and test family only.

## How to use this page

- Run the **smoke path** after every deployment.
- Run the **full path** before a beta release or after changes to authentication, permissions,
  child data, goals, AAC, visual schedules, home sessions, logs, or parent-facing flows.
- Record the environment, build/commit, tester, date, test tenant, and test family before starting.
- Use synthetic names and a mailbox that the tester can access. Never use a real family's data.
- After each handoff, refresh the receiving role's screen and verify the change is visible there.

The test mailbox must be reachable in staging. Local CI uses the test email outbox instead of a
real provider; production checks should not depend on SendGrid credits or a personal mailbox.

## Current implementation snapshot

The following capabilities are implemented in the current application. The exact screens available
depend on the signed-in role.

### Superadmin

- Tenant list, tenant detail, tenant status/profile management, and tenant health information.
- Shared clinical taxonomy: domains, skills, skill items, disciplines, modalities, and related
  review workflows.
- Global home activity guides, visual schedule templates, and AAC templates.
- AI tagging POC review and taxonomy review tooling.
- Superadmin invitations and account settings.
- Beta-interest submissions and Contact Us submissions.
- This Manual, including live Prisma database structure.

### Tenant Admin, Therapist, and Viewer

- Tenant business profile and account settings.
- Tenant disciplines and therapist roster/invitations.
- Parent roster and parent detail views.
- Child roster and child detail pages, with role-based visibility.
- Goals, goal items, evidence, IEP upload/manual entry, and IEP progress views.
- Session logging with outcome, support level, modality, home/centre context, and evidence.
- AAC templates, visual schedule templates, child AAC boards, and child visual schedules.
- Home-session drafting, editing, publishing, archiving, and run reports.
- Child activities, growth, therapist questions, companion/schedule read visibility, and progress
  updates to parents.
- Therapist profile and assigned-child restrictions.
- Viewer read-only restrictions.

### Parent-facing app

- Parent registration, email verification, login, consent, and first-use onboarding.
- Child creation and child/profile management.
- Home, Goals, Growth, Activities, Logs, Profile, and account settings.
- AAC talking board and visual schedules as independent features; neither is required to use the
  other.
- Home-session practice and activity completion.
- Text, photo, and voice-note logging where enabled by the environment.
- IEP and goal visibility, growth evidence, progress updates, therapist questions, care-team
  invitations, recurring weekly schedule, notifications, and Companion AI.
- Growth V2/narrative pilot where the feature flag or deployed build enables it; deterministic
  fallback content must remain available if the narrative service is unavailable.

## Test data

Create a fresh run-scoped set of records:

| Record | Example | Requirement |
|---|---|---|
| Superadmin | `e2e.superadmin@<test-domain>` | Existing or seeded account |
| Tenant | `E2E Centre <run-id>` | Disposable, active tenant |
| Tenant Admin | `tenant.admin+<run-id>@<test-domain>` | Invitation acceptance tested |
| Therapist | `therapist+<run-id>@<test-domain>` | Assigned to the test child |
| Second Therapist | `therapist2+<run-id>@<test-domain>` | Used for isolation checks |
| Parent | `parent+<run-id>@<test-domain>` | Reachable mailbox for verification |
| Child | `E2E Child <run-id>` | Synthetic profile only |
| Content | One goal, IEP, AAC board, visual schedule, and home session | Used for handoffs |

Use a second tenant and an unrelated child when testing tenant isolation. Keep a small PDF/image,
photo, and short audio file available for upload checks.

## Smoke path

The smoke path should be short enough to run after every deployment:

1. Superadmin can log in and open Tenants.
2. Tenant Admin can log in and open the test tenant's Kids page.
3. Therapist can log in and open the assigned child, but not an unassigned child.
4. Parent can log in and open Home for the test child.
5. Therapist creates or opens one published goal-linked activity/content item.
6. Parent opens and uses one AAC board or one visual schedule.
7. Parent creates one log/evidence entry.
8. Therapist refreshes and can see the parent's activity.
9. Parent refreshes and can see the therapist-published content.
10. Each role can log out, and a protected page no longer loads as an authenticated user.

## 1. Superadmin platform journey

### Authentication and access

1. Log in with the Superadmin account.
2. Try an incorrect password and confirm the error is clear and no session is created.
3. Refresh the dashboard and open each Superadmin navigation item.
4. Confirm a Tenant Admin, Therapist, or Viewer cannot open Superadmin routes by direct URL.

**Expected:** Superadmin navigation loads without blank pages; protected routes enforce the role on
the server as well as in the browser.

### Tenant lifecycle

1. Create or select the disposable test tenant.
2. Review and update its profile/status.
3. Invite the Tenant Admin and confirm the invitation arrives in the test mailbox/outbox.
4. Accept the invitation and complete the tenant account setup.
5. Return to Superadmin and confirm the tenant status and user relationship are correct.
6. Suspend the disposable tenant and confirm its staff cannot use tenant screens.
7. Reactivate it before continuing the remaining tests.

### Shared platform content

1. Create or select a global AAC template and verify its symbols/labels.
2. Create or select a global visual schedule template and verify its steps/images.
3. Create or review a home activity guide.
4. Open taxonomy and verify domains, skills, items, discipline, and modality values.
5. If AI tagging is enabled, review a tagging result and confirm a human can accept or override
   it before saving.
6. Invite a second Superadmin, verify acceptance, then revoke or disable the disposable account.

**Expected:** global content is available to the tenant after publishing, while draft/archived
content remains appropriately hidden.

## 2. Tenant Admin journey

### Tenant setup and roster

1. Log in as Tenant Admin.
2. Complete or update the business profile and verify it survives a refresh.
3. Configure the tenant's disciplines.
4. Invite the lead Therapist, resend once, and verify the invitation lifecycle.
5. Accept the Therapist invitation in a separate session.
6. Create or select the synthetic Parent and Child.
7. Confirm the child belongs to the correct tenant and assign the lead Therapist.
8. Add the second Therapist but do not assign them to the child.

### Child setup

1. Open the child profile and verify basic details.
2. Upload a test IEP or enter a manual IEP.
3. Confirm at least one goal, goal item, baseline, success criterion, and measurement method.
4. Add centre evidence and confirm it is labelled as centre data.
5. Confirm the parent/child relationship is visible to the permitted tenant users.

### Tenant content

1. Create or select a tenant AAC template.
2. Create or select a tenant visual schedule template.
3. Confirm the templates are visible to permitted staff and usable for the test child.
4. Open the child's support team and verify assigned and guest therapists are distinguishable.
5. Confirm Viewer can read the child but cannot create, edit, publish, or delete content.

## 3. Therapist journey

1. Log in as the lead Therapist and complete the professional profile.
2. Open Kids and confirm only assigned/explicitly shared children are visible.
3. Try a direct URL for the unassigned child's detail page.
4. Open the assigned child and review Goals, IEP, Logs, Activities, Growth, AAC, visual
   schedules, home sessions, support team, questions, and updates where present.
5. Create or update a goal and add a goal item.
6. Create an IEP or draft an IEP progress report, review it, and save it.
7. Create a home session using one or more goals; edit the draft; publish it; verify the published
   state is distinct from draft.
8. Create or modify the child's AAC board and publish/save it.
9. Create or modify a visual schedule, including its steps and images, and publish/save it.
10. Add a session log with an outcome, support level, modality, date, and home/centre context.
11. Add evidence for a goal item and verify the resulting counts/statistics.
12. Answer a parent question, or create one if the environment supports that workflow.
13. Draft a parent progress update, check the displayed statistics, edit the text, and send it.

**Expected:** content is editable only while allowed, published content is visible to the parent,
and therapist data is limited to assigned or explicitly shared children.

## 4. Parent-facing journey

### Registration and first use

1. Register with the run-scoped test email.
2. Retrieve the six-digit verification code from the test mailbox/outbox.
3. Complete parent name and consent.
4. Create the synthetic child and complete required onboarding.
5. Refresh and log in again.
6. Confirm Home opens with the correct child and first-use guidance.

### Core navigation

1. Open Home, Goals, Growth, Activities, Logs, Profile, and Account.
2. Switch child if the account has more than one child.
3. Confirm loading, empty, error, and back-navigation states do not lose saved data.
4. Confirm the parent cannot access tenant or Superadmin URLs.

### AAC and visual schedule independence

AAC path:

1. Open or create the child's AAC talking board.
2. Use several symbols and confirm the interaction is recorded where usage statistics are shown.
3. Refresh and confirm the board remains usable.
4. Verify the Therapist/Tenant view can see the relevant usage/activity.

Visual schedule path:

1. Open or create a visual schedule without creating an AAC board first.
2. Start and complete one or more schedule steps.
3. Verify completion/activity data after refresh.
4. Verify the Therapist/Tenant view can see the relevant activity.

**Expected:** a parent can use AAC only, visual schedules only, or both. One feature must not be a
hidden prerequisite for the other.

### Logs and evidence

1. Create a text log against the relevant goal.
2. Upload a photo log if enabled.
3. Record a short voice note if enabled and wait for transcription/processing.
4. Confirm the saved text, media, transcript, and any AI suggestion are readable.
5. Verify the Therapist can see the new entry after refresh.

### Growth, activities, and communication

1. Open Goals and Growth and verify the child's evidence and trend data.
2. Open Growth V2 if enabled and verify its narrative is grounded in visible evidence.
3. Temporarily exercise the narrative failure/fallback path in a non-production environment.
4. Open Activities and complete a suggested or therapist-published activity.
5. Open a home session and complete a practice run if one is available.
6. Read a sent progress update and confirm it is marked read.
7. Ask Companion a general question and a logging-related message; confirm the two intents route
   correctly and no diagnosis, medication, or safety-critical advice is produced.
8. View and edit the recurring weekly schedule; verify duplicate day/time slots are rejected.
9. Invite a Therapist to the care team, verify pending/accepted state, then test revoke/unlink on
   the disposable records.

## 5. Cross-role handoff verification

Run this as one connected scenario, refreshing between roles:

| Producer | Action | Receiver | Verify |
|---|---|---|---|
| Superadmin | Publishes tenant/global template | Tenant | Template is available in the tenant scope |
| Tenant Admin | Assigns therapist and creates child/goal | Therapist | Child and goal are visible to the assigned therapist |
| Therapist | Publishes home session/AAC/schedule | Parent | Parent sees only published content for their child |
| Parent | Uses content and adds a log/evidence entry | Therapist | Activity and evidence appear with correct context |
| Therapist | Sends progress update | Parent | Update is visible and can be marked read |
| Parent | Invites therapist/care-team member | Tenant/Therapist | Link or pending invitation is correctly represented |
| Tenant | Reviews aggregate child activity | Superadmin | Platform metadata is visible without unnecessary clinical detail |

## 6. Permissions and isolation

For every role, test both navigation and direct URL/API access:

- Parent cannot view another parent's child, tenant pages, or Superadmin pages.
- Therapist cannot view an unassigned child or another tenant's private data.
- Tenant Admin cannot view or mutate another tenant.
- Viewer can read permitted tenant data but cannot mutate it.
- Superadmin-only taxonomy, tenant, invitation, and platform routes reject other roles.
- Draft, archived, revoked, expired, and suspended records are handled correctly.
- `401` is returned without authentication and `403` is returned for wrong-role/wrong-scope access.

## 7. UX and resilience checks

- Parent flows work at the mobile viewport; admin flows work at desktop and narrow responsive
  widths.
- Keyboard focus, labels, buttons, dialogs, and error messages are usable.
- Long child names, long goal titles, Hindi labels, and missing optional images do not break layout.
- Refresh, browser back, slow network, failed upload, expired session, and retry states are clear.
- Empty states explain the next useful action.
- No screen displays ciphertext, raw IDs, broken image URLs, or an unhandled error boundary.
- Voice, photo, AAC, and visual-schedule media remain scoped to the intended child and tenant.

## Release evidence and cleanup

Record for each run:

- Environment and deployed commit/build.
- Test tenant, users, child, and mailbox alias.
- Passed/failed steps and links to screenshots, traces, or logs.
- Any skipped feature and why it was unavailable.
- Whether email, media, AI, and notification providers were real or stubbed.

After the run, delete or archive only the disposable records created for that run. In production,
do not suspend real tenants, delete real family records, or test account deletion; use staging for
destructive lifecycle checks.

## Automation mapping

The manual plan is the source of truth for the human journey. The corresponding browser suite
should be organized as:

- `e2e/tests/admin/superadmin-lifecycle.spec.ts`
- `e2e/tests/admin/tenant-onboarding.spec.ts`
- `e2e/tests/admin/therapist-workflow.spec.ts`
- `e2e/tests/admin/rbac-isolation.spec.ts`
- `e2e/tests/parent/signup-onboarding.spec.ts`
- `e2e/tests/parent/parent-core-journey.spec.ts`
- `e2e/tests/parent/aac.spec.ts`
- `e2e/tests/parent/visual-schedules.spec.ts`
- `e2e/tests/cross-role/care-team-handoff.spec.ts`

The automated suite must use a deterministic test outbox locally and a dedicated reachable
mailbox in staging. It should not send test verification codes to a personal address.

For the detailed business-vs-browser QA operating model, case IDs, release gates, and commands,
see **QA Operating Plan**. The runnable project is the repository's `qa/` folder.
