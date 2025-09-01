-- Nettoyer les séquences incorrectes et permettre à la fonction de repartir avec la bonne configuration
-- Supprimer les séquences existantes pour les devis pour cette organisation pour qu'elles soient recréées avec le bon numéro de départ

DELETE FROM public.numbering_sequences 
WHERE organization_id = 'e93015be-cfc6-4a1d-9b6b-06e9bc554bb5' 
  AND document_type = 'quote';