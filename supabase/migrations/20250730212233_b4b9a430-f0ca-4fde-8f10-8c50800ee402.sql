-- Permettre à invoice_number d'être NULL pour que le trigger puisse le générer
ALTER TABLE public.invoices ALTER COLUMN invoice_number DROP NOT NULL;