# Staging business acceptance and release smoke

This is the non-destructive release gate for the admin and parent deployments.
Run it against a staging deployment before beta rollout; the same shell check
can be run against production after deployment.

## Automated shell smoke

The smoke command checks API health and that both deployed SPAs return their
application shell. It does not log in, create records, send email, upload media,
or mutate production data.

```sh
npm --prefix qa run test:release-smoke
```

For staging, provide the staging origins explicitly:

```sh
RELEASE_ADMIN_URL=https://admin-staging.example.com \
RELEASE_PARENT_URL=https://app-staging.example.com \
RELEASE_API_URL=https://admin-staging.example.com \
npm --prefix qa run test:release-smoke
```

## Manual business acceptance

Use a disposable staging tenant, family, and reachable test mailbox. Record the
deployed commit, browser, tester, timestamp, and test record IDs in the release
ticket. Never use a real child's data or a personal mailbox.

| ID | Role | Acceptance check | Expected result |
|---|---|---|---|
| `REL-AUTH-001` | Parent | Register, receive code, verify, sign in | Parent reaches Home with the correct child context |
| `REL-AUTH-002` | Staff | Sign in as Tenant Admin, Therapist, and Viewer | Each role lands in the correct admin area |
| `REL-XROLE-001` | Tenant Admin/Therapist | Create child, assign therapist, refresh | Therapist sees only the assigned child |
| `REL-XROLE-002` | Therapist/Parent | Publish one AAC board and one visual schedule | Parent can open and use both after refresh |
| `REL-XROLE-003` | Therapist/Parent | Publish a home session and complete one trial | Therapist sees the completed result |
| `REL-DATA-001` | Parent/Therapist | Add a note, photo, and voice log | Each entry saves and is visible to the intended care team |
| `REL-DATA-002` | Parent | Open Goals, Growth, Activities, Profile | Each surface loads without an error or raw ID |
| `REL-RECOVERY-001` | QA | Retry a failed AI/media action in staging | The user sees a readable recovery path and can retry |
| `REL-RBAC-001` | QA | Try a direct URL/API from the wrong tenant/role | Access is denied and no data leaks |
| `REL-UX-001` | QA | Check phone width, desktop width, keyboard Tab path | No horizontal overflow; primary actions are reachable and named |

## Sign-off

- [ ] Automated shell smoke passed against staging.
- [ ] Parent authentication and first-use path passed.
- [ ] Staff role and tenant-isolation checks passed.
- [ ] Therapist → parent AAC, schedule, session, and log handoffs passed.
- [ ] Recovery and responsive/keyboard checks passed.
- [ ] No Critical/High release blocker remains.
- [ ] Disposable staging data was deleted or explicitly retained.
