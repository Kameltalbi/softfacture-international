-- Vérifier et corriger les triggers qui forcent la date lors de la validation

-- Disable le trigger qui force la date lors de la validation
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_trigger ON public.invoices;

-- Créer un nouveau trigger qui ne force PAS la date
CREATE OR REPLACE FUNCTION public.enforce_draft_invoice_rules_v2()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    -- Si la facture est en brouillon, elle ne doit JAMAIS avoir de numéro
    IF NEW.statut = 'brouillon' THEN
        NEW.invoice_number := NULL;
        -- Ne pas forcer la suppression de la date en brouillon
    END IF;
    
    -- Si la facture passe de brouillon à validée
    IF (OLD IS NULL OR OLD.statut = 'brouillon') AND NEW.statut = 'validee' THEN
        -- ✅ PRÉSERVER le numéro saisi manuellement
        IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
            NEW.invoice_number := generate_invoice_number_transaction(NEW.organization_id);
        END IF;
        
        -- ✅ PRÉSERVER la date saisie manuellement - NE PAS forcer CURRENT_DATE
        -- Si aucune date n'est fournie, utiliser CURRENT_DATE seulement comme fallback
        IF NEW.date IS NULL THEN
            NEW.date := CURRENT_DATE;
        END IF;
    END IF;
    
    -- Si une facture validée repasse en brouillon, supprimer le numéro mais garder la date
    IF OLD.statut != 'brouillon' AND NEW.statut = 'brouillon' THEN
        NEW.invoice_number := NULL;
        -- Ne pas supprimer la date pour permettre la modification
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Recréer le trigger avec la nouvelle fonction
CREATE TRIGGER enforce_draft_invoice_rules_trigger
    BEFORE INSERT OR UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_draft_invoice_rules_v2();