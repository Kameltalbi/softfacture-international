-- Réparer les séquences de numérotation pour éviter les doublons

-- Fonction pour réparer et nettoyer les séquences
SELECT repair_and_clean_sequence(
  get_user_organization_id(), 
  'invoice', 
  2025
);

-- Vérifier l'état des séquences après réparation
SELECT * FROM numbering_sequences 
WHERE organization_id = get_user_organization_id() 
AND document_type = 'invoice';