# BUG-015 — Checkout Keyboard Shortcuts Recorded Unwanted Sales and Cleared Carts

**Bug ID:** BUG-015
**Bug title:** Enter and Esc were treated as shortcuts when meant for something else, and Enter could submit twice
**Date:** 2026-12-04
**Severity:** High — duplicate and unintended sales (stock and money records)
**Module:** Frontend / POS (`frontend/app/dashboard/pos/page.tsx`)

---

## Problem description

The window-level key handler skipped only text inputs, and called checkout even
while a sale was already being saved.

## Symptoms

- Enter with "Hold Sale" selected recorded a sale.
- Esc to close the new-customer window or the Held Sales list emptied the cart.
- Pressing Enter twice on a slow connection recorded two sales.

## Root cause

No check for focused buttons, open windows or menus, held-down keys, or a
submission in progress. The button was disabled while saving; the key was not.

## Reproduction steps

Add an item, click outside any field, press Enter twice quickly.

## Expected vs actual behavior

Expected: one sale. Actual: two.

## Architecture diagram (ASCII)

```
 keydown -> held down? -> typing / window / menu? -> Enter on button/link? -> shortcut
 submit  -> submittedRef locked? -> validate -> lock -> POST /sales
                                                  error: unlock
```

## Request/response communication flow

One `POST /api/v1/sales` per cart. The server doesn't detect duplicates.

## Sequence of events

First submit locks → further Enter/click ignored → success navigates away (stays
locked) or error unlocks for retry.

## Files modified

- `frontend/app/dashboard/pos/page.tsx`

## Code changes summary

Added the guards above and a `submittedRef` lock.

## Why the fix works

A ref changes immediately, so a second key press can't slip in before the screen
re-renders or while navigating.

## Side effects

After clicking a button with the mouse, Enter presses that button again (normal
browser behaviour) instead of completing the sale.

## Testing performed

End to end against the real backend: all edge cases failed before and pass after;
Enter still completes and Esc still clears when nothing is selected.

## Prevention strategies

A keyboard shortcut for an action needs the same guards as its button. Consider a
server-side duplicate check (idempotency key) for sales.

## Lessons learned

The normal shortcut path passed; only "key meant for something else" cases failed.

## Related bugs

BUG-007 (checkout mismatches).

## References

`HOW_IT_WORKS.md` §9.
