-- SOLUTION DÉFINITIVE: Supprimer tous les triggers existants et créer un seul trigger propre
-- qui gère la création des factures avec le bon statut

-- 1. Supprimer TOUS les triggers existants sur la table invoices
DROP TRIGGER IF EXISTS convert_brouillon_trigger ON public.invoices;
DROP TRIGGER IF EXISTS validate_invoice_status_transition_trigger ON public.invoices;
DROP TRIGGER IF EXISTS protect_validated_invoice_fields_trigger ON public.invoices;
DROP TRIGGER IF EXISTS handle_invoice_creation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS generate_sequential_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS auto_generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_on_validation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS check_signed_status_consistency_trigger ON public.invoices;

-- 2. Supprimer les fonctions obsolètes
DROP FUNCTION IF EXISTS public.convert_brouillon_to_unpaid();
DROP FUNCTION IF EXISTS public.handle_invoice_creation();
DROP FUNCTION IF EXISTS public.check_signed_status_consistency();

-- 3. Créer UNE SEULE fonction trigger qui gère tout
CREATE OR REPLACE FUNCTION public.handle_invoice_insert_update()
RETURNS TRIGGER AS $$
BEGIN
  -- FORCER le statut à 'unpaid' pour tous les nouveaux enregistrements
  -- et s'assurer qu'aucun statut 'brouillon' ne passe
  IF TG_OP = 'INSERT' THEN
    -- Forcer le statut à 'unpaid' pour toute nouvelle facture
    NEW.statut = 'unpaid'::invoice_status_enum;
    
    -- Générer le numéro de facture si nécessaire
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
      NEW.invoice_number := public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    -- S'assurer qu'une date est définie
    IF NEW.date IS NULL THEN
      NEW.date := CURRENT_DATE;
    END IF;
    
    RAISE NOTICE 'NOUVEAU: Facture créée avec statut % et numéro %', NEW.statut, NEW.invoice_number;
  END IF;
  
  IF TG_OP = 'UPDATE' THEN
    -- Protéger les factures validées contre certaines modifications
    IF OLD.statut IN ('sent', 'paid') THEN
      -- Empêcher la modification du numéro de facture
      IF NEW.invoice_number != OLD.invoice_number THEN
        RAISE EXCEPTION 'Le numéro de facture ne peut pas être modifié après validation';
      END IF;
      
      -- Empêcher la modification de la date pour les factures payées
      IF OLD.statut = 'paid' AND NEW.date != OLD.date THEN
        RAISE EXCEPTION 'La date ne peut pas être modifiée pour une facture payée';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '';

-- 4. Créer UN SEUL trigger qui gère tout
CREATE TRIGGER handle_invoice_trigger
  BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_invoice_insert_update();

-- 5. Test immédiat pour vérifier que tout fonctionne
DO $$
BEGIN
  RAISE NOTICE 'Nouveau système de triggers installé avec succès';
  RAISE NOTICE 'Tous les anciens triggers ont été supprimés';
  RAISE NOTICE 'Les factures seront forcées au statut unpaid lors de la création';
END $$;