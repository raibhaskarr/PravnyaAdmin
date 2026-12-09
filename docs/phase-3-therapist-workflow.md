# Phase 3 — Therapist workflow resilience

## Implemented

- Added a reusable retryable error state for therapist-facing data loads.
- The session logger now distinguishes a failed roster load from an empty caseload and can retry without leaving the page.
- Goal loading failures in the session logger can be retried for the selected child.
- Child Growth and Activities tabs now show an actionable retry state instead of remaining on an indefinite loading screen.
- Child profile loading failures now have a retry path.

## Scope

The therapist and centre workflows already support caseloads, goals, session logs, home sessions, AAC, visual schedules, and reports. This phase starts by making those daily workflows dependable when an API request is interrupted. The next slice can focus on the centre/therapist dashboard and operational summaries.
