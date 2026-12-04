# BUG-013 — One Shop's Held Sales and Cached Lists Visible to Another on the Same Browser

**Bug ID:** BUG-013
**Bug title:** Held sales used one shared browser key, and logout kept cached data
**Date:** 2026-12-04
**Severity:** High — data from one shop shown to a user of another
**Module:** Frontend / POS, login and logout

---

## Problem description

1. Held sales were stored in `localStorage` under `pos-held-sales`, with no shop id.
2. Logout removed only the cached current user. Other cached lists stayed.

## Symptoms

After a different shop signed in on the same computer, "Held Sales" listed the
first shop's carts and customer names. After logging out and signing in without a
page reload, the Customers page showed the previous shop's customers.

## Root cause

Both pieces of browser-side storage predate multi-tenancy and weren't scoped by
shop. The server's isolation was never bypassed.

## Reproduction steps

1. Shop A: hold a sale. Open Customers.
2. Log out, sign in as Shop B in the same tab.
3. Open Customers, then the POS "Held Sales" list.

## Expected vs actual behavior

Expected: only Shop B's data. Actual: Shop A's customers and held sale.

## Architecture diagram (ASCII)

```
 localStorage  pos-held-sales:<shop A id>   -> shown to shop A only
               pos-held-sales:<shop B id>   -> shown to shop B only
 React Query cache  -- cleared on logout, login and registration
```

## Request/response communication flow

Held sales saved under the old shared key are claimed by calling
`GET /products/:id` for the first item. 200 = this shop's sale, moved to its key.
404 = another shop's, left in place.

## Sequence of events

POS opens → loads this shop's key → checks old shared key → moves what belongs to
this shop.

## Files modified

- `frontend/app/dashboard/pos/held-sales.ts` (new)
- `frontend/app/dashboard/pos/page.tsx`
- `frontend/components/layout/dashboard-header.tsx`
- `frontend/components/login-form.tsx`
- `frontend/components/register-shop-form.tsx`

## Code changes summary

Held-sale storage moved into a `useHeldSales(shopId)` hook with a per-shop key.
`queryClient.clear()` on logout, login and registration.

## Why the fix works

Each shop reads only its own key, and no cached list survives an account change.

## Side effects

An old held sale whose first product the shop can't load stays under the old key
and isn't shown. Users of the same shop on one browser still share held sales,
which is intended for a shared counter.

## Testing performed

Browser tests with a stubbed API: held sale hidden from the other shop, still
there for its owner, old-format held sale claimed only by the owner, and no
leftover customers after switching accounts. The first, third and last failed
before the fix.

## Prevention strategies

Anything kept in the browser that belongs to a shop must carry the shop id in its
key. Clear the query cache whenever the signed-in account changes.

## Lessons learned

Server-side tenant isolation doesn't cover what the browser remembers.

## Related bugs

BUG-003 (held sales list).

## References

`PROJECT_DOCUMENTATION.md` §5.0 and §8.2.
