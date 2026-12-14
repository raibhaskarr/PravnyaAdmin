# Pravnya QA Project

This is the operating entry point for Pravnya quality assurance. It combines:

- the business acceptance plan in the Superadmin Manual;
- browser workflow coverage in `e2e/` using Playwright; and
- the commands below for repeatable local/CI execution.

The manual is the source of truth for what must be proven. The `e2e/` project is the source of
truth for executable browser tests. New browser cases should be added under `e2e/tests/` and
linked to a case ID from `backend/docs/manual/08-qa-operating-plan.md`.

## Run from the repository root

```sh
npm --prefix qa run test:check
npm --prefix qa run test:smoke
npm --prefix qa run test:admin
npm --prefix qa run test:parent
npm --prefix qa run test:parent-desktop
npm --prefix qa run test:cross-role
npm --prefix qa run test:release-smoke
npm --prefix qa run test:full
```

The Playwright project starts an isolated backend, admin app, parent app, and test database. See
`TESTING.md` for database setup, test email behavior, and browser installation.

## What exists today

- `e2e/tests/admin/superadmin.spec.ts` covers Superadmin login and invalid-password handling.
- `e2e/tests/parent/` covers the current parent authentication, onboarding, Home, Goals, Growth,
  Activities, Logs, Profile, and layout flows.
- `e2e/tests/cross-role/care-team-handoff.spec.ts` covers therapist-created AAC and home-session
  publishing, parent use, and therapist-side usage/report verification.
- `e2e/tests/admin/tenant-care-team.spec.ts` covers Tenant Admin parent/child creation,
  therapist assignment, and therapist caseload visibility.
- `e2e/tests/admin/role-boundaries.spec.ts` covers viewer read-only behavior and therapist route
  restrictions.
- `e2e/tests/admin/security-isolation.spec.ts` covers separate-tenant list/detail/goal/IEP API
  denial and confirms the other tenant's child is absent from the browser roster.
- `e2e/tests/admin/therapist-clinical.spec.ts` covers therapist AI-assisted session logging and
  IEP draft, edit, and finalise behavior.
- `e2e/tests/admin/superadmin-lifecycle.spec.ts` covers tenant invitation/revocation, tenant
  status/KYC audit, taxonomy, and home-guide access.
- `e2e/tests/cross-role/iep-handoff.spec.ts` covers therapist share → parent open → read receipt.
- `e2e/tests/parent/media-recovery.spec.ts` covers AI provider retry and microphone-permission
  recovery messaging.
- `e2e/tests/parent/responsive-accessibility.spec.ts` covers mobile overflow, bottom navigation,
  and keyboard reachability.
- `e2e/tests/admin/responsive-accessibility.spec.ts` covers the narrow admin shell, keyboard
  navigation drawer control, and overflow.
- `e2e/tests/admin/media-assets.spec.ts` covers a therapist schedule photo upload failing once,
  preserving the picker, retrying, and publishing the schedule.
- `e2e/tests/parent/accessibility-audit.spec.ts` and `e2e/tests/admin/accessibility-audit.spec.ts`
  check visible controls for accessible names and exercise keyboard focus on key parent/admin
  surfaces.
- `e2e/tests/admin/axe-audit.spec.ts` and `e2e/tests/parent/axe-audit.spec.ts` run axe against
  the admin route matrix and parent Welcome/Home/Goals/Growth/Activities/Profile/logging states.
- `qa/staging-release-smoke.md` is the non-destructive staging/release smoke and business-acceptance
  checklist; `test:release-smoke` verifies deployed shells and API health.

## Test data rules

- Use synthetic, run-scoped tenant, staff, parent, child, and media records.
- Local/CI verification codes come from the in-memory outbox; do not use a personal mailbox.
- Never commit credentials, real family data, recordings, photos, or verification codes.
- Clean up disposable staging data after each run.

## Expected workflow for a new case

1. Add or update the business acceptance case in the manual.
2. Give it a stable ID such as `BIZ-THER-003` or `BR-PAR-007`.
3. Add the executable Playwright test under the appropriate `e2e/tests/` role directory.
4. Use accessible locators and assert user-visible outcomes, not implementation details.
5. Run the narrow test, then `npm --prefix qa run test:check` and the relevant suite.
6. Attach failure evidence and update the case status during review.
