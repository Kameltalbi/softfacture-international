-- Réparer les séquences pour éviter les doublons de numéros de facture

-- Nettoyer les séquences de factures pour 2025
DELETE FROM public.numbering_sequences 
WHERE document_type = 'invoice' 
AND year = 2025;

-- Recréer les séquences avec les bons types
INSERT INTO public.numbering_sequences (
  organization_id, 
  document_type, 
  year, 
  month, 
  current_number
)
SELECT DISTINCT 
  i.organization_id,
  'invoice'::text,
  2025::integer,
  NULL::integer,
  COALESCE(
    (SELECT MAX(
      CASE 
        WHEN invoice_number ~ '^F2025-[0-9]{4,5}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4,5}$') AS INTEGER)
        ELSE 0 
      END
    ) FROM public.invoices 
     WHERE organization_id = i.organization_id 
     AND EXTRACT(year FROM COALESCE(date, created_at)) = 2025
     AND NOT est_annulee
     AND invoice_number IS NOT NULL), 
    0
  )::integer
FROM public.invoices i
WHERE i.organization_id IS NOT NULL;