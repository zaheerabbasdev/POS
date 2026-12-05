# BUG-018 — Warranty-Claim Repairs Showed an Internal Code

**Bug ID:** BUG-018
**Bug title:** The note on a repair opened from a warranty claim contained the warranty's database id
**Date:** 2026-12-05
**Severity:** Low — looks broken to staff and customers
**Module:** Warranties, Repairs

---

## Problem description

The claim wrote `covered under warranty <uuid>` into the repair's notes.

## Symptoms

A long code in the Notes box and on the receipt.

## Root cause

`createWarrantyClaim` interpolated `warranty.id`.

## Reproduction steps

Claim a warranty, open the new repair.

## Expected vs actual behavior

Expected: readable note. Actual: a UUID.

## Architecture diagram (ASCII)

```
 claim -> repair.remarks = "Warranty claim — covered under warranty until YYYY-MM-DD."
```

## Request/response communication flow

Unchanged.

## Sequence of events

New claims store the expiry date; older notes have the id removed when read.

## Files modified

- `backend/src/modules/warranties/warranty.service.ts`
- `backend/src/modules/repairs/repairNotes.ts`

## Code changes summary

New wording; `splitRemarks` strips an id following "covered under warranty".

## Why the fix works

Covers both new and existing records without editing stored data.

## Side effects

Saving the notes on an old repair stores the cleaned text.

## Testing performed

Desktop 1.0.3: new claim and old-style note both display without a code.

## Prevention strategies

Never put database ids into text meant for people.

## Lessons learned

The link between claim and warranty needs a field, not a sentence, if it is ever needed.

## Related bugs

BUG-017.

## References

`warranty.service.ts`.
