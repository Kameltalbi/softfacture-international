-- Supprimer l'ancienne contrainte et en créer une nouvelle avec les statuts de paiement partiel
ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_status_check;

ALTER TABLE public.invoices ADD CONSTRAINT invoices_status_check 
CHECK (status = ANY (ARRAY[
  'draft'::text, 
  'unpaid'::text, 
  'paid'::text, 
  'cancelled'::text, 
  'sent'::text, 
  'envoyee'::text, 
  'payee'::text, 
  'non payee'::text,
  'partially_paid'::text,
  'partiellement payée'::text
]));