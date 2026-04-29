
-- QA: cofnij production_date batcha LOD-2026-3105 o 25h aby umożliwić dyspozycję B2B (test dojrzewania)
UPDATE production_batches 
SET production_date = production_date - interval '25 hours'
WHERE batch_number = 'LOD-2026-3105';
