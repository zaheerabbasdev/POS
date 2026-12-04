# BUG-014 — Product and Purchase Edit Windows Overwrote Typed Changes

**Bug ID:** BUG-014
**Bug title:** A background refresh reset the edit form while the user was typing
**Date:** 2026-12-04
**Severity:** Medium — typed changes silently lost, old values saved
**Module:** Frontend / Products, Purchases

---

## Problem description

Both forms called `reset()` in a `useEffect` that depended on a record coming from
a live query.

## Symptoms

Fields jumped back to the saved values mid-edit. Saving then stored those values.

## Root cause

When a refetch returned changed data (for example stock changed by a sale), the
record object changed, the effect ran again and reset every field.

## Reproduction steps

1. Products → Edit; change the name.
2. Wait over 30 seconds, drop and restore the connection, with the record changed
   in the meantime.

## Expected vs actual behavior

Expected: typed fields kept. Actual: replaced by the saved values.

## Architecture diagram (ASCII)

```
 live query -> record -> useForm({ values, resetOptions: { keepDirtyValues } })
                          untouched field: takes new value
                          edited field:    keeps what was typed
```

## Request/response communication flow

Unchanged.

## Sequence of events

Window opens → form body mounts, keyed on the record id → refetches update only
untouched fields → closing unmounts the body.

## Files modified

- `frontend/app/dashboard/products/product-form-dialog.tsx`
- `frontend/app/dashboard/products/page.tsx`
- `frontend/app/dashboard/purchases/[id]/purchase-edit-dialog.tsx`

## Code changes summary

Form moved into a body component; `useEffect` reset removed. Dropdowns and the
checkbox now pass `shouldDirty: true`. While an edited product loads, the window
shows a spinner instead of briefly showing an "Add Product" form.

## Why the fix works

`keepDirtyValues` distinguishes edited fields from untouched ones.

## Side effects

If someone else changes the same field you're editing, your value wins on save.

## Testing performed

Browser tests with a stubbed API: typed text and dropdown survive a refresh and
are what gets saved; reopening and "Add" start clean. The survival checks failed
before. Add and edit product also run against the real backend.

## Prevention strategies

Don't `reset()` from an effect that depends on query data. When using
`keepDirtyValues`, every `setValue` from a control needs `shouldDirty: true`.

## Lessons learned

Eight other dialogs still use the effect pattern; their inputs are stable today,
but would hit this if fed from a live query.

## Related bugs

None numbered; the same class was fixed earlier with key-based remounts.

## References

`PROJECT_DOCUMENTATION.md` §8.2.
