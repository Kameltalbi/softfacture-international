-- Corriger le conflit entre les triggers de validation

-- Supprimer le trigger problématique qui force le retour en brouillon
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_trigger ON public.invoices;

-- Créer un nouveau trigger qui respecte la validation
CREATE OR REPLACE FUNCTION public.smart_invoice_rules()
RETURNS TRIGGER AS $$
BEGIN
    -- Si c'est une nouvelle facture ET qu'elle est en brouillon
    IF (TG_OP = 'INSERT' AND NEW.statut = 'brouillon') THEN
        NEW.invoice_number := NULL;
        NEW.date := NULL;
    -- Si on passe de brouillon à validée (validation)
    ELSIF (OLD.statut = 'brouillon' AND NEW.statut = 'validee') THEN
        -- Laisser les autres triggers gérer le numéro et la date
        -- Ne rien forcer ici
        NULL;
    -- Si une facture validée repasse en brouillon (restauration)
    ELSIF (OLD.statut != 'brouillon' AND NEW.statut = 'brouillon') THEN
        NEW.invoice_number := NULL;
        NEW.date := NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le nouveau trigger
CREATE TRIGGER smart_invoice_rules_trigger
    BEFORE INSERT OR UPDATE ON public.invoices
    FOR EACH ROW EXECUTE FUNCTION public.smart_invoice_rules();

-- Vérifier l'ordre des triggers (plus important d'abord)
SELECT trigger_name, action_timing, event_manipulation 
FROM information_schema.triggers 
WHERE event_object_table = 'invoices' 
AND event_manipulation = 'UPDATE'
ORDER BY trigger_name;