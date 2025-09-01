-- Supprimer la facture problématique F2025-0001 qui bloque la création de nouvelles factures
-- Cette facture semble être une facture de test créée avec une date de 2024 mais un numéro 2025

DELETE FROM invoice_items 
WHERE invoice_id IN (
  SELECT id FROM invoices 
  WHERE invoice_number = 'F2025-0001' 
  AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
);

DELETE FROM invoices 
WHERE invoice_number = 'F2025-0001' 
AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Remettre la séquence à 0 pour que la première facture soit F2025-0001
UPDATE numbering_sequences 
SET current_number = 0,
    updated_at = now()
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND document_type = 'invoice' 
  AND year = 2025;