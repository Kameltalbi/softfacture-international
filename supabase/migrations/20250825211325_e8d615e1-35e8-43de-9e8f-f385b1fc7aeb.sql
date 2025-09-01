-- Supprimer la table document_sequences qui fait doublon avec document_numberings
DROP TABLE IF EXISTS public.document_sequences CASCADE;