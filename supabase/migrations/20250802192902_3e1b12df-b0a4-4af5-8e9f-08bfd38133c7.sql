-- Fix the invoice status enum 
DO $$ 
BEGIN
    -- Create the enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invoice_status_enum') THEN
        CREATE TYPE invoice_status_enum AS ENUM ('unpaid', 'sent', 'paid', 'cancelled');
    END IF;
END $$;

-- Update the status column to use the enum
ALTER TABLE invoices 
  ALTER COLUMN status TYPE invoice_status_enum 
  USING status::text::invoice_status_enum;