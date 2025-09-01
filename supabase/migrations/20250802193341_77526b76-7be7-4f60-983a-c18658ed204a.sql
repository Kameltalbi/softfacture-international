-- Recreate the invoice_status_enum properly
DROP TYPE IF EXISTS invoice_status_enum CASCADE;
CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');

-- Ensure the statut column uses the enum with proper default
ALTER TABLE invoices 
  ALTER COLUMN statut SET DEFAULT 'unpaid'::invoice_status_enum;