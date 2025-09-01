-- Add custom_taxes_used column to credit_notes table to store which custom taxes were applied
ALTER TABLE public.credit_notes 
ADD COLUMN custom_taxes_used TEXT[] DEFAULT '{}';

-- Add comment to explain the column
COMMENT ON COLUMN public.credit_notes.custom_taxes_used IS 'Array of custom tax IDs that were applied to this credit note';