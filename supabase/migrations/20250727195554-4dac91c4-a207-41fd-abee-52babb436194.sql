-- Ajouter une contrainte d'unicité sur la table numbering_sequences
-- pour que la fonction get_next_document_number fonctionne correctement avec ON CONFLICT

-- D'abord, nettoyer les doublons existants en gardant le plus récent pour chaque combinaison
DELETE FROM public.numbering_sequences
WHERE id NOT IN (
  SELECT DISTINCT ON (organization_id, document_type, year, COALESCE(month, -1)) id
  FROM public.numbering_sequences
  ORDER BY organization_id, document_type, year, COALESCE(month, -1), updated_at DESC
);

-- Ajouter la contrainte d'unicité manquante
ALTER TABLE public.numbering_sequences 
ADD CONSTRAINT numbering_sequences_unique_key 
UNIQUE (organization_id, document_type, year, month);