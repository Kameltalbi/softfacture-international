-- Simplify by removing all enum complications and using text
-- Drop all existing enum-related types
DROP TYPE IF EXISTS invoice_status_enum CASCADE;

-- Make sure the status column is text
ALTER TABLE invoices 
  ALTER COLUMN status TYPE text;

-- Set a simple default
ALTER TABLE invoices 
  ALTER COLUMN status SET DEFAULT 'unpaid';

-- Convert any existing enum values to text values
UPDATE invoices 
SET status = CASE 
  WHEN status = 'brouillon' THEN 'unpaid'
  WHEN status = 'validee' THEN 'sent'
  WHEN status = 'payee' THEN 'paid'
  WHEN status = 'annulee' THEN 'cancelled'
  ELSE status
END;