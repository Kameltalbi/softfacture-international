-- Fix the invoice status enum with proper default handling
DO $$ 
BEGIN
    -- Create the enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invoice_status_enum') THEN
        CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');
    END IF;
END $$;

-- First remove the default
ALTER TABLE invoices ALTER COLUMN status DROP DEFAULT;

-- Update the column type
ALTER TABLE invoices 
  ALTER COLUMN status TYPE invoice_status_enum 
  USING status::text::invoice_status_enum;

-- Set the new default
ALTER TABLE invoices ALTER COLUMN status SET DEFAULT 'unpaid'::invoice_status_enum;