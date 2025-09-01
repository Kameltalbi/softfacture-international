-- Supprimer TOUS les triggers redondants sur invoices
DROP TRIGGER IF EXISTS generate_invoice_number_at_creation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS trigger_generate_invoice_number ON public.invoices;
DROP TRIGGER IF EXISTS trg_assign_invoice_number ON public.invoices;
DROP TRIGGER IF EXISTS smart_invoice_rules_trigger ON public.invoices;
DROP TRIGGER IF EXISTS handle_invoice_creation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS invoice_validation_number_trigger ON public.invoices;

-- Créer UN SEUL trigger simple pour la création de factures
CREATE OR REPLACE FUNCTION public.simple_invoice_creation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    -- Assurer que le statut est 'unpaid' par défaut
    IF NEW.statut IS NULL THEN
        NEW.statut = 'unpaid';
    END IF;
    
    -- Assurer qu'une date est définie
    IF NEW.date IS NULL THEN
        NEW.date = CURRENT_DATE;
    END IF;
    
    -- Générer le numéro de facture seulement si pas déjà défini
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number = public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Créer le trigger unique
CREATE TRIGGER simple_invoice_creation_trigger
    BEFORE INSERT ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.simple_invoice_creation();