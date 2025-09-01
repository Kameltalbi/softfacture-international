-- Ajouter 'credit_note' à la contrainte des types de documents
ALTER TABLE public.document_numberings 
DROP CONSTRAINT IF EXISTS document_numberings_document_type_check;

ALTER TABLE public.document_numberings 
ADD CONSTRAINT document_numberings_document_type_check 
CHECK (document_type = ANY(ARRAY['invoice'::text, 'quote'::text, 'delivery_note'::text, 'purchase_order'::text, 'credit_note'::text]));

-- S'assurer que les paramètres de numérotation pour les avoirs existent
INSERT INTO public.document_numberings (organization_id, document_type, prefix, format, reset_frequency, next_number)
SELECT DISTINCT 
  o.id,
  'credit_note',
  'AV',
  'yearly',
  'yearly',
  1
FROM public.organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM public.document_numberings dn 
  WHERE dn.organization_id = o.id 
  AND dn.document_type = 'credit_note'
);