-- Fix invoice status enum issue
-- Drop and recreate the enum to ensure it's properly defined
DROP TYPE IF EXISTS invoice_status_enum CASCADE;

-- Recreate the enum type
CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');

-- Update the invoices table to use the enum
ALTER TABLE invoices 
  ALTER COLUMN statut TYPE invoice_status_enum 
  USING statut::text::invoice_status_enum;