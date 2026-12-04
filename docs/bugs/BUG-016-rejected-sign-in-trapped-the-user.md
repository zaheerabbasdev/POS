# BUG-016 — A Rejected Sign-in Could Not Be Removed

**Bug ID:** BUG-016
**Bug title:** With a cookie the engine rejects, the user could neither sign out nor reach the login page
**Date:** 2026-12-04
**Severity:** High — the user is locked out of the app until they clear browser data
**Module:** Auth (backend routes, frontend layout guard)

---

## Problem description

`POST /auth/logout` required a valid sign-in, and `proxy.ts` treats the mere
presence of the cookie as signed in.

## Symptoms

Empty dashboard, "Sign out" fails, `/login` redirects back to `/dashboard`. The
engine logs "Account is inactive or no longer exists" with 401 over and over.

## Root cause

Only the server can remove the httpOnly cookie, and it refused to do so for
exactly the sessions that needed removing. Nothing in the screens reacted to the
401 either, despite a comment in `proxy.ts` saying the user would be sent to login.

## Reproduction steps

Sign in, then deactivate the account (or point the engine at a different
database), and reload.

## Expected vs actual behavior

Expected: back at the login page. Actual: stuck on the dashboard.

## Architecture diagram (ASCII)

```
 /auth/me 401 -> TenantRedirectGuard -> POST /auth/logout (public) -> cookie cleared
                                     -> full load of /login or /admin/login
```

## Request/response communication flow

`POST /api/v1/auth/logout` now returns 200 with or without a valid session.

## Sequence of events

Page opens → current-user request rejected → guard signs out → login page.

## Files modified

- `backend/src/modules/auth/auth.routes.ts`
- `frontend/components/tenant-redirect-guard.tsx`

## Code changes summary

Removed `authenticate` from logout; the layout guard signs out on a 401 from
`/auth/me`.

## Why the fix works

The cookie can always be cleared, and clearing it happens without the user doing
anything.

## Side effects

None expected: logout only clears the caller's own cookie. A session rejected in
the middle of a page is handled at the next current-user check, not instantly.

## Testing performed

Browser test with a rejected cookie, starting at `/dashboard`,
`/admin/dashboard` and `/login`: all three failed before and pass after; signing
in again and signing out also pass.

## Prevention strategies

Logout must never depend on the session being valid.

## Lessons learned

Switching databases is a quick way to test how the app treats a dead session.

## Related bugs

BUG-013 (login and logout housekeeping).

## References

`PROJECT_DOCUMENTATION.md` §6.
