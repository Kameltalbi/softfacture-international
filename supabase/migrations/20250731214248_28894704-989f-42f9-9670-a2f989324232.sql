-- Ajouter une colonne type pour distinguer les deux types d'avoirs
ALTER TABLE public.credit_notes 
ADD COLUMN type text NOT NULL DEFAULT 'economique' 
CHECK (type IN ('facture_liee', 'economique'));

-- Mettre à jour les avoirs existants qui ont un original_invoice_id pour les marquer comme "facture_liee"
UPDATE public.credit_notes 
SET type = 'facture_liee' 
WHERE original_invoice_id IS NOT NULL;

-- Ajouter un commentaire pour documenter les types
COMMENT ON COLUMN public.credit_notes.type IS 'Type d''avoir: facture_liee (remboursement lié à une facture) ou economique (geste commercial)';

-- Créer un index pour améliorer les performances des requêtes par type
CREATE INDEX IF NOT EXISTS idx_credit_notes_type ON public.credit_notes(type);
CREATE INDEX IF NOT EXISTS idx_credit_notes_organization_type ON public.credit_notes(organization_id, type);