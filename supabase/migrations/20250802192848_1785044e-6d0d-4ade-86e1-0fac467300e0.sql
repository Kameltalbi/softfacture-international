-- Fix the invoice status enum by correcting the column reference
-- First ensure the enum exists
CREATE TYPE IF NOT EXISTS invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');

-- Now update the correct column (status, not statut) 
ALTER TABLE invoices 
  ALTER COLUMN status TYPE invoice_status_enum 
  USING status::text::invoice_status_enum;