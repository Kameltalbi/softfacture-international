-- Corriger la séquence de numérotation pour 2025
-- La facture F2025-0001 existe déjà, donc la séquence doit être à 1 pour que la prochaine soit F2025-0002
UPDATE numbering_sequences 
SET current_number = 1,
    updated_at = now()
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND document_type = 'invoice' 
  AND year = 2025;