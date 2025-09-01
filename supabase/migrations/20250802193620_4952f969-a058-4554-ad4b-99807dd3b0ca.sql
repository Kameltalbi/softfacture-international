-- Ensure the invoice_status_enum exists and recreate it if needed
-- This will fix the "type does not exist" error

-- Drop existing enum if it exists
DROP TYPE IF EXISTS invoice_status_enum CASCADE;

-- Recreate the enum with the correct values
CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');

-- Make sure the invoices table column is properly typed
ALTER TABLE invoices 
  ALTER COLUMN statut TYPE invoice_status_enum 
  USING CASE 
    WHEN statut::text = 'draft' THEN 'unpaid'::invoice_status_enum
    WHEN statut::text = 'brouillon' THEN 'unpaid'::invoice_status_enum
    WHEN statut::text = 'validee' THEN 'sent'::invoice_status_enum
    WHEN statut::text = 'payee' THEN 'paid'::invoice_status_enum
    WHEN statut::text = 'annulee' THEN 'cancelled'::invoice_status_enum
    ELSE 'unpaid'::invoice_status_enum
  END;

-- Set the default value
ALTER TABLE invoices 
  ALTER COLUMN statut SET DEFAULT 'unpaid'::invoice_status_enum;