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