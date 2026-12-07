# Phase 1 — Reliability and data safety

## Implemented

- Parent onboarding child creation is idempotent. Re-submitting the gender step updates the existing child instead of creating a duplicate; the backend also returns the parent's earliest child for repeated first-child requests.
- Child names are trimmed and whitespace-only names are rejected before persistence.
- Parent evidence dates are validated before Prisma receives them, and unknown centre IDs return a controlled 404 instead of a database error.
- Parent IEP acceptance validates referenced skills and disciplines before `createMany`, preventing foreign-key errors from becoming 500 responses.
- Therapist invitation email input is trimmed and normalized to lowercase.
- Centre picker directory and create failures are caught and shown in the UI.
- Log photo and audio object URLs are revoked when their current preview changes or the screen unmounts.
- Growth keeps the first-seen display label for a stable centre ID.

## Verification

- Parent app: 36 test files, 476 passing tests.
- Admin frontend: 2 test files, 11 passing tests.
- Backend TypeScript typecheck: passed.
- Backend integration tests: not runnable in this checkout because `backend/.env.test` is absent and the available local database is named `prantrack`; the test harness correctly refuses non-test database names.

## Follow-up prerequisite

Create `backend/.env.test` with a dedicated database whose name contains `test` or `_ci`, then run the focused parent integration tests before merging backend changes.
