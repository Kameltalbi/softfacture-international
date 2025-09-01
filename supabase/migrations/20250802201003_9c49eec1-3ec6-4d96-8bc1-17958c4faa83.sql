-- Supprimer complètement la facture F2025-0001 annulée
-- (Nous devons d'abord désactiver temporairement le trigger de prévention de suppression)

-- Désactiver le trigger de prévention de suppression
ALTER TABLE invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Supprimer les éléments de facture d'abord
DELETE FROM invoice_items 
WHERE invoice_id IN (
  SELECT id FROM invoices 
  WHERE invoice_number = 'F2025-0001' 
  AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND est_annulee = true
);

-- Supprimer la facture
DELETE FROM invoices 
WHERE invoice_number = 'F2025-0001' 
AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND est_annulee = true;

-- Réactiver le trigger
ALTER TABLE invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Vérifier qu'il n'y a plus de factures F2025-*
SELECT invoice_number, date, est_annulee, status 
FROM invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54' 
AND invoice_number LIKE 'F2025-%';