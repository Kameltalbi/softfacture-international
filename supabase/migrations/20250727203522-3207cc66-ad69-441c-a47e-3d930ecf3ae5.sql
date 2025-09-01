-- Migration corrigée : Numérotation immédiate et interdiction de suppression
-- Suppression de la migration précédente et application de la nouvelle logique

-- 1. Ajouter le champ est_annulee pour marquer les factures annulées
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS est_annulee boolean DEFAULT false;

-- 2. Créer l'enum pour les statuts si il n'existe pas déjà
DO $$ BEGIN
    CREATE TYPE invoice_status_enum AS ENUM ('brouillon', 'validee', 'payee');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Ajouter la colonne statut avec contrainte
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS statut invoice_status_enum DEFAULT 'brouillon';

-- 4. Mettre à jour les statuts existants basés sur le status actuel
UPDATE public.invoices 
SET statut = CASE 
    WHEN status = 'paid' THEN 'payee'::invoice_status_enum
    WHEN status IN ('sent', 'validated', 'signed') THEN 'validee'::invoice_status_enum
    ELSE 'brouillon'::invoice_status_enum
END
WHERE statut IS NULL;

-- 5. Rendre la colonne statut obligatoire
ALTER TABLE public.invoices 
ALTER COLUMN statut SET NOT NULL;

-- 6. S'assurer que invoice_number est NOT NULL (numérotation immédiate)
-- D'abord, générer des numéros pour les factures qui n'en ont pas
UPDATE public.invoices 
SET invoice_number = 'F' || EXTRACT(year FROM created_at) || '-' || LPAD(id::text, 3, '0')
WHERE invoice_number IS NULL OR invoice_number = '';

-- Rendre invoice_number obligatoire
ALTER TABLE public.invoices 
ALTER COLUMN invoice_number SET NOT NULL;

-- 7. Fonction pour générer automatiquement un numéro de facture à la création
CREATE OR REPLACE FUNCTION public.generate_invoice_number_on_insert()
RETURNS TRIGGER AS $$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
BEGIN
  -- Si un numéro est déjà fourni, ne pas le modifier
  IF NEW.invoice_number IS NOT NULL AND NEW.invoice_number != '' THEN
    RETURN NEW;
  END IF;
  
  current_year := EXTRACT(year FROM COALESCE(NEW.date, CURRENT_DATE));
  
  -- Utiliser la fonction existante pour générer le numéro
  SELECT get_next_document_number(
    NEW.organization_id,
    'invoice',
    'yearly',
    'F',
    'yearly'
  ) INTO new_invoice_number;
  
  NEW.invoice_number := new_invoice_number;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. Créer le trigger pour la génération automatique
DROP TRIGGER IF EXISTS auto_generate_invoice_number ON public.invoices;
CREATE TRIGGER auto_generate_invoice_number
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_invoice_number_on_insert();

-- 9. Fonction pour valider une facture (passage de brouillon à validée)
CREATE OR REPLACE FUNCTION public.validate_invoice(invoice_id UUID)
RETURNS void AS $$
BEGIN
  -- Vérifier que la facture existe et est en brouillon
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'brouillon'
    AND organization_id = get_user_organization_id()
  ) THEN
    RAISE EXCEPTION 'Facture introuvable ou déjà validée';
  END IF;
  
  -- Passer la facture au statut validée
  UPDATE public.invoices 
  SET statut = 'validee',
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Fonction pour marquer une facture comme payée
CREATE OR REPLACE FUNCTION public.mark_invoice_as_paid(invoice_id UUID)
RETURNS void AS $$
BEGIN
  -- Vérifier que la facture existe et est validée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'validee'
    AND organization_id = get_user_organization_id()
  ) THEN
    RAISE EXCEPTION 'Facture introuvable ou non validée';
  END IF;
  
  -- Passer la facture au statut payée
  UPDATE public.invoices 
  SET statut = 'payee',
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Fonction pour annuler une facture (uniquement si brouillon)
CREATE OR REPLACE FUNCTION public.cancel_invoice(invoice_id UUID, motif TEXT DEFAULT 'Facture annulée')
RETURNS void AS $$
BEGIN
  -- Vérifier que la facture existe et peut être annulée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'brouillon'
    AND organization_id = get_user_organization_id()
    AND est_annulee = false
  ) THEN
    RAISE EXCEPTION 'Seules les factures en brouillon peuvent être annulées';
  END IF;
  
  -- Marquer la facture comme annulée
  UPDATE public.invoices 
  SET est_annulee = true,
      notes = COALESCE(notes || E'\n\n', '') || 'ANNULÉE: ' || motif,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Contraintes pour empêcher la suppression des factures
CREATE OR REPLACE FUNCTION public.prevent_invoice_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'La suppression des factures est strictement interdite. Utilisez l''annulation pour les brouillons ou créez un avoir pour les factures validées.';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Appliquer la contrainte de non-suppression
DROP TRIGGER IF EXISTS prevent_invoice_deletion_trigger ON public.invoices;
CREATE TRIGGER prevent_invoice_deletion_trigger
  BEFORE DELETE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_invoice_deletion();

-- 13. Contrainte pour empêcher la modification du numéro des factures validées
CREATE OR REPLACE FUNCTION public.protect_validated_invoice_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- Si la facture est validée ou payée, protéger certains champs
  IF OLD.statut IN ('validee', 'payee') THEN
    -- Empêcher la modification du numéro de facture
    IF NEW.invoice_number != OLD.invoice_number THEN
      RAISE EXCEPTION 'Le numéro de facture ne peut pas être modifié après validation';
    END IF;
    
    -- Empêcher la modification de la date pour les factures payées
    IF OLD.statut = 'payee' AND NEW.date != OLD.date THEN
      RAISE EXCEPTION 'La date ne peut pas être modifiée pour une facture payée';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer la protection des champs
DROP TRIGGER IF EXISTS protect_validated_invoice_fields_trigger ON public.invoices;
CREATE TRIGGER protect_validated_invoice_fields_trigger
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_validated_invoice_fields();

-- 14. Index pour optimiser les requêtes sur statut et est_annulee
CREATE INDEX IF NOT EXISTS idx_invoices_statut ON public.invoices(statut);
CREATE INDEX IF NOT EXISTS idx_invoices_est_annulee ON public.invoices(est_annulee);
CREATE INDEX IF NOT EXISTS idx_invoices_statut_organization ON public.invoices(organization_id, statut);

-- 15. Commentaires pour la documentation
COMMENT ON COLUMN public.invoices.statut IS 'Statut de la facture: brouillon (modifiable), validee (verrouillée), payee (réglée)';
COMMENT ON COLUMN public.invoices.est_annulee IS 'Indique si la facture a été annulée (garde la traçabilité)';
COMMENT ON FUNCTION public.validate_invoice IS 'Valide une facture brouillon en la verrouillant';
COMMENT ON FUNCTION public.cancel_invoice IS 'Annule une facture brouillon (pas de suppression)';
COMMENT ON FUNCTION public.mark_invoice_as_paid IS 'Marque une facture validée comme payée';

-- 16. Politiques RLS pour les nouvelles fonctions
GRANT EXECUTE ON FUNCTION public.validate_invoice TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_invoice TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_invoice_as_paid TO authenticated;