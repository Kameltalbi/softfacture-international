-- Corriger définitivement la séquence pour 2025
-- Puisque F2025-0001 existe déjà, la séquence doit être à 1 pour que 
-- le prochain numéro généré soit F2025-0002 (1+1=2)

UPDATE numbering_sequences 
SET current_number = 1,
    updated_at = now()
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
  AND document_type = 'invoice' 
  AND year = 2025;

-- Vérifier qu'il n'y a pas de conflit avec les triggers existants
-- En forçant un test de génération pour s'assurer que le prochain numéro sera F2025-0002

-- Afficher l'état actuel pour vérification
DO $$
DECLARE
    current_seq_number INTEGER;
    next_would_be TEXT;
BEGIN
    SELECT current_number INTO current_seq_number 
    FROM numbering_sequences 
    WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
      AND document_type = 'invoice' 
      AND year = 2025;
    
    next_would_be := 'F2025-' || LPAD((current_seq_number + 1)::TEXT, 4, '0');
    
    RAISE NOTICE 'Séquence actuelle: %, Prochain numéro: %', current_seq_number, next_would_be;
END $$;