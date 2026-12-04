# BUG-012 — Clicking Inside a Pop-up Window Closed It

**Bug ID:** BUG-012
**Bug title:** Dimmed background layer sat on top of every pop-up window and swallowed mouse clicks
**Date:** 2026-12-04
**Severity:** Critical — mouse use of every pop-up window was broken
**Module:** Frontend / global styles (`frontend/app/globals.css`)

---

## Problem description

Every Mantine `Modal` in the app (add/edit forms, confirmations, quick-add
customer) rendered underneath its own dimmed overlay.

## Symptoms

The window looked blurred. Clicking a field or button inside it closed the window
without saving.

## Root cause

`globals.css` set `.mantine-Modal-overlay { z-index: 300 }` and
`.mantine-Modal-content { z-index: 301 }`. The content sits inside
`.mantine-Modal-inner`, which creates its own stacking context at Mantine's
default modal level (200). The content's 301 only applied inside that context, so
the overlay at 300 covered the whole window. Added in `f3fc920` ("update the UI").

## Reproduction steps

1. Products → Add Product.
2. Click the Name field with the mouse.

## Expected vs actual behavior

Expected: the field takes focus. Actual: the window closes.

## Architecture diagram (ASCII)

```
 before:  overlay (z 300)          <- receives every click
          modal-inner (z 200)
            └─ content (z 301)     <- trapped inside the 200 layer

 after:   modal-inner (z 200, later in the page)  <- on top
          overlay (z 200)
```

## Request/response communication flow

None — display only.

## Sequence of events

Open window → click inside → browser delivers the click to the overlay → overlay's
click handler closes the window.

## Files modified

- `frontend/app/globals.css`

## Code changes summary

Removed both `z-index` rules and left a comment explaining why not to add them.

## Why the fix works

Mantine's own defaults already place the window above its overlay.

## Side effects

None found. Dropdowns inside windows were exercised in the tests below.

## Testing performed

Real mouse clicks at screen coordinates in the Add Product and POS new-customer
windows: failed before, pass after. Further form tests selected dropdown values
and saved from inside windows.

## Prevention strategies

Change window layering through the Mantine `zIndex` prop or theme, not by
targeting its internal class names. After a styling change, click inside one
pop-up with the mouse.

## Lessons learned

Type checks and builds pass with this bug; only using the screen reveals it.

## Related bugs

BUG-003 (another styling rule making a control unusable).

## References

Commit `f3fc920`.
