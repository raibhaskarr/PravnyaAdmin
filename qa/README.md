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
npm --prefix qa run test:full
```

The Playwright project starts an isolated backend, admin app, parent app, and test database. See
`TESTING.md` for database setup, test email behavior, and browser installation.

## What exists today

- `e2e/tests/admin/superadmin.spec.ts` covers Superadmin login and invalid-password handling.
- `e2e/tests/parent/` covers the current parent authentication, onboarding, Home, Goals, Growth,
  Activities, Logs, Profile, and layout flows.
- The QA plan identifies the next missing executable groups: Tenant Admin, Therapist, cross-role
  handoff, and tenant/RBAC isolation.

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
