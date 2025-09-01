-- Marquer la facture F2025-0001 comme annulée au lieu de la supprimer
UPDATE invoices 
SET est_annulee = true,
    updated_at = now()
WHERE invoice_number = 'F2025-0001' 
  AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Vérifier si la facture a été marquée comme annulée
SELECT invoice_number, date, est_annulee, status
FROM invoices 
WHERE invoice_number = 'F2025-0001' 
  AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';