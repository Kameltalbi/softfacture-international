-- Réparer les séquences pour toutes les organisations ayant des factures

-- D'abord, nettoyer toutes les séquences existantes pour les factures 2025
DELETE FROM public.numbering_sequences 
WHERE document_type = 'invoice' 
AND year = 2025;

-- Recréer les séquences correctes pour chaque organisation
INSERT INTO public.numbering_sequences (
  organization_id, 
  document_type, 
  year, 
  month, 
  current_number
)
SELECT DISTINCT 
  i.organization_id,
  'invoice',
  2025,
  NULL,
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
  ) as current_number
FROM public.invoices i
WHERE i.organization_id IS NOT NULL;