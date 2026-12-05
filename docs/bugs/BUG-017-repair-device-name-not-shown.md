# BUG-017 — A Repair's Typed Device Name Didn't Show

**Bug ID:** BUG-017
**Bug title:** A device typed into a new repair was saved but never displayed in the list or header
**Date:** 2026-12-05
**Severity:** Medium — staff couldn't tell which device a ticket was for
**Module:** Repairs (`backend/src/modules/repairs/`)

---

## Problem description

The repair form takes a free-text device name. It was stored inside `remarks`, while the screens showed only a linked catalogue product's name.

## Symptoms

Repairs list and detail showed "—" for the device. The name appeared inside the notes box as `Device: ...`.

## Root cause

`createRepair` wrote the text into `remarks`; `toRepairListItem` read only `repair.product`.

## Reproduction steps

Add a repair, type a device name, open the repairs list.

## Expected vs actual behavior

Expected: the typed name. Actual: "—".

## Architecture diagram (ASCII)

```
 remarks = "Device: X · IMEI (unregistered): Y · <technician notes>"
             \______ device / imei ______/    \__ notes __/
```

## Request/response communication flow

Same response shape. `device`/`imei` fall back to the typed values; `remarks` returns only the notes.

## Sequence of events

Create stores the prefixes → list/detail split them out → saving notes puts the prefixes back.

## Files modified

- `backend/src/modules/repairs/repairNotes.ts` (new)
- `backend/src/modules/repairs/repair.service.ts`

## Code changes summary

Added `splitRemarks`/`joinRemarks` and used them on create, read and update.

## Why the fix works

The stored data already held the name, so existing repairs show it without any database change.

## Side effects

Notes that themselves start with `Device: ` would be read as a device name. A catalogue product still takes priority.

## Testing performed

Desktop 1.0.3, throwaway data: name shown in the list; kept after saving and after clearing notes.

## Prevention strategies

Give data its own column if it ever needs searching or filtering.

## Lessons learned

Check that every field a form accepts is shown somewhere.

## Related bugs

BUG-018.

## References

`repair.service.ts`, `createRepair`.
