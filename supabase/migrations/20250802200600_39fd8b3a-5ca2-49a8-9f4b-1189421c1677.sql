-- Remettre la séquence à 0 pour que la première facture active soit F2025-0001
UPDATE numbering_sequences 
SET current_number = 0,
    updated_at = now()
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND document_type = 'invoice' 
  AND year = 2025;

-- Vérifier l'état de la séquence
SELECT current_number, year, document_type, updated_at
FROM numbering_sequences 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND document_type = 'invoice' 
  AND year = 2025;