-- Fix the check constraint to include 'unpaid' status
ALTER TABLE invoices DROP CONSTRAINT invoices_status_check;

-- Add the updated constraint with 'unpaid' included
ALTER TABLE invoices ADD CONSTRAINT invoices_status_check 
CHECK (status = ANY (ARRAY['unpaid'::text, 'draft'::text, 'sent'::text, 'paid'::text, 'overdue'::text, 'partially_paid'::text, 'validated'::text, 'cancelled'::text]));