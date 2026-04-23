
-- Add batch_id column to delivery_items for proper inventory_move tracking
ALTER TABLE public.delivery_items 
ADD COLUMN batch_id uuid REFERENCES public.production_batches(id);
