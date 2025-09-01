-- Fix the invoice status issue by working with the actual 'status' column
-- The invoices table has a 'status' column (text), not 'statut'

-- First ensure the enum exists
DROP TYPE IF EXISTS invoice_status_enum CASCADE;
CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');

-- Convert the status column to use the enum
ALTER TABLE invoices 
  ALTER COLUMN status TYPE invoice_status_enum 
  USING CASE 
    WHEN status = 'draft' THEN 'unpaid'::invoice_status_enum
    WHEN status = 'brouillon' THEN 'unpaid'::invoice_status_enum
    WHEN status = 'validee' THEN 'sent'::invoice_status_enum
    WHEN status = 'payee' THEN 'paid'::invoice_status_enum
    WHEN status = 'annulee' THEN 'cancelled'::invoice_status_enum
    WHEN status = 'unpaid' THEN 'unpaid'::invoice_status_enum
    WHEN status = 'sent' THEN 'sent'::invoice_status_enum
    WHEN status = 'paid' THEN 'paid'::invoice_status_enum
    WHEN status = 'cancelled' THEN 'cancelled'::invoice_status_enum
    ELSE 'unpaid'::invoice_status_enum
  END;

-- Set the default value
ALTER TABLE invoices 
  ALTER COLUMN status SET DEFAULT 'unpaid'::invoice_status_enum;