# BUG-019 — Detail Pages Split the Discount and Showed Internal Wording

**Bug ID:** BUG-019
**Bug title:** "-0" broke onto two lines and payments read as SALE_PAYMENT · DEBIT_CARD
**Date:** 2026-12-05
**Severity:** Low — visual, but on screens customers see
**Module:** Frontend: sale, purchase, cash drawer, expenses, inventory history, reports

---

## Problem description

`MoneyText` rendered a paragraph, so it dropped below any text around it; codes were printed as stored.

## Symptoms

Minus sign above the number; payment amounts on a separate line; capital codes.

## Root cause

A `<p>` nested inside a `<p>`; no label mapping.

## Reproduction steps

Open any sale or purchase.

## Expected vs actual behavior

Expected: `-0`, `Payment · Debit card`. Actual: split lines and codes.

## Architecture diagram (ASCII)

```
 <Text>-<MoneyText/></Text>   MoneyText: <p> -> <span>
 code -> codeLabel() -> words
```

## Request/response communication flow

None.

## Sequence of events

Display only.

## Files modified

- `frontend/components/currency-display.tsx`
- `frontend/lib/code-label.ts` (new)
- sale and purchase detail pages, cash drawer, expenses, inventory history, reports

## Code changes summary

`MoneyText` is now a `<span>`; stored codes go through `codeLabel`.

## Why the fix works

An inline element stays on the line; one helper words every code.

## Side effects

None seen.

## Testing performed

Desktop 1.0.3: discount on one line and plain payment wording on both detail pages; no nesting errors there.

## Prevention strategies

Inline value components should render spans. Never print enum values directly.

## Lessons learned

Hydration warnings were pointing at this all along.

## Related bugs

None.

## References

`currency-display.tsx`.
