# Pravnya Phase 0 Baseline

Date: 2026-12-07
Repository: `PravnyaAdmin`

## Deployment map

| Surface | Domain | Source | Purpose |
| --- | --- | --- | --- |
| Parent app | `app.pravnya.com` | `parent-app/` | Parent onboarding, logs, goals, growth, AAC, visual schedules, sessions, profile |
| AAC-only PWA | `aac.pravnya.com` | `parent-app/aac.html` and `parent-app/src/aac-pwa/` | Standalone talking board |
| Therapist/centre/admin panel | `admin.pravnya.com` | `frontend/` | Staff workflows, tenant management, templates, IEPs, sessions, and superadmin tools |
| Shared API | Same-origin `/api` in production | `backend/` | Authentication, authorization, records, media, AI, notifications |

The parent app README previously referred to `app2.pravnya.com`; it now matches the Vite configuration and current
deployment naming: `app.pravnya.com`.

## Test roles

Phase 0 uses synthetic local/E2E data only. Do not create or reuse real family accounts for QA.

| Role | Primary surface | Baseline journey |
| --- | --- | --- |
| Parent | `app.pravnya.com` | Sign up, add child, log note/photo/voice, review goals/growth, use AAC and schedules |
| Therapist | `admin.pravnya.com` | Sign in, open assigned child, review goals/IEP/logs, create home session, update AAC/schedules |
| Tenant Admin | `admin.pravnya.com` | Manage centre profile, therapists, parents, kids, templates, and permissions |
| Viewer | `admin.pravnya.com` | Read-only roster and child review without edit actions |
| Superadmin | `admin.pravnya.com` | Manage tenants, taxonomy, shared templates, beta/contact submissions, and superadmins |

The E2E seed already provides synthetic accounts and demo-family data. Production QA should use separate accounts
with clearly synthetic names and no real child information.

## Baseline checks

- [ ] Verify `app.pravnya.com`, `aac.pravnya.com`, and `admin.pravnya.com` resolve and serve HTTPS.
- [ ] Verify `/api/health` is reachable through the production proxy.
- [ ] Verify parent and staff login separately.
- [ ] Verify logout clears the relevant session and local offline data.
- [ ] Verify parent app refreshes the current account from `/parent-auth/me`.
- [ ] Verify the AAC-only PWA can return to the main app.
- [ ] Verify a seeded parent can complete the first useful action: create a log.
- [ ] Verify a seeded therapist can open a child and publish a home session.
- [ ] Verify a tenant admin cannot access another tenant's data.
- [ ] Verify a viewer cannot mutate tenant data.
- [ ] Verify a superadmin can access the admin-only navigation.
- [ ] Capture desktop parent, mobile parent, desktop admin, and narrow admin screenshots.

## Local command baseline

From the repository root:

```sh
cd frontend && npm run typecheck && npm test
cd ../parent-app && npm run build && npm test
cd ../e2e && npm test
```

The E2E suite requires a database whose name contains `test`. Production credentials must never be used for this
baseline.

## Phase 0 validation result

- [x] Parent app production build passed.
- [x] Parent app unit/component suite passed: 36 files, 471 passing tests, 3 expected failures, 2 TODO tests.
- [x] Admin frontend typecheck and production build passed.
- [x] Admin frontend unit/component suite passed: 2 files, 11 passing tests.
- [ ] E2E suite against a test database and local server stack; the runner started but hung before test output,
  indicating the local test database/server prerequisite still needs to be checked.
- [ ] Authenticated screenshots for every role.
- [ ] Production DNS/HTTPS/API health checks during a stable network window.

Build warnings to track, not release blockers:

- Parent and admin bundles contain chunks larger than 500 kB; code-splitting can be addressed in the performance phase.
- Vite reports a future `configLoader: native` warning for `__dirname` in `parent-app/vite.config.ts`.
- `npm ci` reports 9 parent-app dependency advisories: 5 moderate, 3 high, and 1 critical; these need triage before
  a broader beta release.

## Known environment limitations at baseline

- Browser automation was unavailable during this review; authenticated visual screenshots remain an explicit follow-up.
- The first local build attempt was blocked by sandbox permissions for temporary files under `node_modules`; the
  elevated validation run completed successfully.
