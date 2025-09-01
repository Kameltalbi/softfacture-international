-- Corriger la facture pour utiliser la devise principale (Dinar Tunisien)
UPDATE invoices 
SET currency_id = (
  SELECT id 
  FROM currencies 
  WHERE organization_id = 'e93015be-cfc6-4a1d-9b6b-06e9bc554bb5' 
  AND is_primary = true 
  LIMIT 1
)
WHERE invoice_number = 'F2025-2025-0101'
AND organization_id = 'e93015be-cfc6-4a1d-9b6b-06e9bc554bb5';