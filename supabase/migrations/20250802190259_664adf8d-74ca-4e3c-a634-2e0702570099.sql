-- Supprimer les anciens triggers qui forcent le statut 'brouillon'
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_trigger ON public.invoices;
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_v2_trigger ON public.invoices;

-- Supprimer les anciennes fonctions qui référencent 'brouillon'  
DROP FUNCTION IF EXISTS public.enforce_draft_invoice_rules();
DROP FUNCTION IF EXISTS public.enforce_draft_invoice_rules_v2();

-- Créer une nouvelle fonction qui respecte les nouveaux statuts
CREATE OR REPLACE FUNCTION public.handle_invoice_creation()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    -- Si aucun statut n'est fourni, utiliser 'unpaid' par défaut
    IF NEW.statut IS NULL THEN
        NEW.statut = 'unpaid';
    END IF;
    
    -- Si aucune date n'est fournie, utiliser la date actuelle
    IF NEW.date IS NULL THEN
        NEW.date = CURRENT_DATE;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Créer le trigger pour la nouvelle fonction
CREATE TRIGGER handle_invoice_creation_trigger
    BEFORE INSERT ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_invoice_creation();