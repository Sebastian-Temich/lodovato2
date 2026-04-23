---
name: Production Module
description: Freezing entry, ripening as informational alert, quality control
type: feature
---

## Production batches
- Each batch has `production_date`, `flavor_id`, `quantity`, `status` (active/blocked).
- Numbering: `LOD-YYYY-XXXX` (random 4 digits per year).

## Ripening (INFORMATIONAL ALERT — NEVER A HARD BLOCK)
- **Threshold**: `<18h` since production = "DOJRZEWANIE" (ripening).
- **Behavior**: System NEVER blocks operations on ripening batches. It always shows:
  - A visual amber `DOJRZEWA` badge on the flavor/batch wherever it appears (B2B catalog, logistics queue, freezer view, transfer form).
  - An AlertDialog before the operation is committed (B2B checkout, logistics dispatch, warehouse transfer): "Anuluj" / "Kontynuuj mimo to".
- **Logging**: When logistics dispatches a ripening batch, a `warning` row is inserted into `alerts` (best-effort, non-blocking) for traceability.
- **Edge cases**:
  - Missing `production_date` → no alert (treat as not ripening).
  - Mixed cart (some flavors ripening, some OK) → single AlertDialog listing the ripening flavors.

## Quality control
- Admin can manually `block` a batch (`status='blocked'`). Blocking IS a hard block (separate concept from ripening) and prevents picking.
- Stale: `>14 days` since production = visual "ZALEGAJĄCE" badge.

## Files
- `src/types/production.ts` — `getBatchStatus`, `isRipening`, `getHoursSinceProduction`, `RIPENING_THRESHOLD_HOURS = 18`.
- `src/hooks/useRipeningFlavors.ts` — per-flavor aggregation of which flavors have ripening stock (used by B2B catalog, cart, logistics queue, freezer view).
- `src/hooks/useBatchSafety.ts` — manual blocking (admin only); unrelated to ripening.
