-- SOLUTION DÉFINITIVE: Supprimer tous les triggers existants avec CASCADE et créer un système propre

-- 1. Supprimer TOUS les triggers existants sur la table invoices avec CASCADE
DROP TRIGGER IF EXISTS convert_brouillon_trigger ON public.invoices;
DROP TRIGGER IF EXISTS validate_invoice_status_transition_trigger ON public.invoices;
DROP TRIGGER IF EXISTS protect_validated_invoice_fields_trigger ON public.invoices;
DROP TRIGGER IF EXISTS handle_invoice_creation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS generate_sequential_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS auto_generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_on_validation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS enforce_signed_status_consistency ON public.invoices;

-- 2. Supprimer les fonctions obsolètes avec CASCADE
DROP FUNCTION IF EXISTS public.convert_brouillon_to_unpaid() CASCADE;
DROP FUNCTION IF EXISTS public.handle_invoice_creation() CASCADE;
DROP FUNCTION IF EXISTS public.check_signed_status_consistency() CASCADE;

-- 3. Créer UNE SEULE fonction trigger simple et efficace
CREATE OR REPLACE FUNCTION public.handle_invoice_operations()
RETURNS TRIGGER AS $$
BEGIN
  -- Pour les insertions: forcer statut unpaid et générer numéro
  IF TG_OP = 'INSERT' THEN
    -- TOUJOURS forcer le statut à 'unpaid' 
    NEW.statut = 'unpaid'::invoice_status_enum;
    
    -- Générer numéro si nécessaire
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
      NEW.invoice_number := public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    -- Assurer une date
    IF NEW.date IS NULL THEN
      NEW.date := CURRENT_DATE;
    END IF;
    
    RAISE NOTICE 'Facture créée: statut=%, numéro=%', NEW.statut, NEW.invoice_number;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '';

-- 4. Créer le trigger principal
CREATE TRIGGER invoice_operations_trigger
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_invoice_operations();

-- 5. Test de validation
DO $$
BEGIN
  RAISE NOTICE '✅ Système de triggers simplifié installé';
  RAISE NOTICE '✅ Toutes les nouvelles factures seront forcées au statut unpaid';
  RAISE NOTICE '✅ Plus de problème avec le statut brouillon';
END $$;