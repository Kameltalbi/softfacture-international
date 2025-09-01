-- Réinitialiser la numérotation pour 2025
-- D'abord, vérifier le plus haut numéro de facture pour 2025
UPDATE numbering_sequences 
SET current_number = (
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN invoice_number ~ '^F2025-[0-9]{4}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ), 
    0
  )
  FROM invoices 
  WHERE organization_id = numbering_sequences.organization_id
  AND invoice_number LIKE 'F2025-%'
),
updated_at = now()
WHERE document_type = 'invoice' 
AND year = 2025;

-- Créer une nouvelle séquence pour 2025 si elle n'existe pas
INSERT INTO numbering_sequences (
  organization_id, 
  document_type, 
  year, 
  month, 
  current_number
)
SELECT DISTINCT 
  organization_id,
  'invoice',
  2025,
  NULL::integer,
  COALESCE(
    (SELECT MAX(
      CASE 
        WHEN invoice_number ~ '^F2025-[0-9]{4}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ) FROM invoices i2 WHERE i2.organization_id = invoices.organization_id AND invoice_number LIKE 'F2025-%'),
    0
  )
FROM invoices 
WHERE NOT EXISTS (
  SELECT 1 FROM numbering_sequences 
  WHERE numbering_sequences.organization_id = invoices.organization_id 
  AND document_type = 'invoice' 
  AND year = 2025
);