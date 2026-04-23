-- Fix BUG-016 legacy data: repair limbo move (truck → NULL) to correct destination
UPDATE public.inventory_moves 
SET to_location = '6d425c91-e13f-4f7c-9cc9-d9ee0cef510d',
    type = 'delivery'
WHERE id = '90579313-0066-4943-b1b2-c618108ce1c0'
  AND to_location IS NULL;