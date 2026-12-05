# BUG-020 — Checkout Panel Pushed Off Screen

**Bug ID:** BUG-020
**Bug title:** Adding items to the cart pushed the payment panel off the right side on laptop-width screens
**Date:** 2026-12-05
**Severity:** High — cashier can't see totals or Complete Sale without scrolling sideways
**Module:** Frontend / POS

---

## Problem description

The cart column could not shrink below its table's width.

## Symptoms

At about 1440 px and narrower, the checkout panel slid out of view once an IMEI item was added.

## Root cause

A flex child without `minWidth: 0` takes its content's minimum width.

## Reproduction steps

1280 px window, add a phone to the cart.

## Expected vs actual behavior

Expected: both columns visible. Actual: checkout cut off.

## Architecture diagram (ASCII)

```
 [ cart column (flex:1, minWidth:0) ][ checkout 380px ]
```

## Request/response communication flow

None.

## Sequence of events

Layout only.

## Files modified

- `frontend/app/dashboard/pos/page.tsx`

## Code changes summary

Added `minWidth: 0` to the cart column and tightened the table's column spacing.

## Why the fix works

The column can now shrink; its table scrolls inside itself if it must.

## Side effects

On very narrow windows the cart table scrolls sideways.

## Testing performed

Recorded checkout at 1440 px before and after for the promotional video; desktop tests pass.

## Prevention strategies

Give flex children holding tables `minWidth: 0`.

## Lessons learned

Filming at a common laptop size found what wide test windows hid.

## Related bugs

BUG-015.

## References

`pos/page.tsx`.
