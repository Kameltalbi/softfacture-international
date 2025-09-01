-- Supprimer les anciens triggers qui attribuent automatiquement des numéros
DROP TRIGGER IF EXISTS auto_generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS generate_sequential_invoice_number_trigger ON public.invoices;

-- Créer un nouveau trigger qui s'assure que les factures brouillon n'ont jamais de numéro
CREATE OR REPLACE FUNCTION public.enforce_draft_invoice_rules()
RETURNS TRIGGER AS $$
BEGIN
    -- Si la facture est en brouillon, elle ne doit pas avoir de numéro ni de date
    IF NEW.statut = 'brouillon' THEN
        NEW.invoice_number := NULL;
        NEW.date := NULL;
    END IF;
    
    -- Si la facture passe de brouillon à validée, attribuer numéro et date
    IF (OLD IS NULL OR OLD.statut = 'brouillon') AND NEW.statut = 'validee' THEN
        -- Utiliser la fonction existante pour générer le numéro
        IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
            NEW.invoice_number := generate_document_number(NEW.organization_id, 'invoice');
        END IF;
        
        -- Attribuer la date du jour si pas définie
        IF NEW.date IS NULL THEN
            NEW.date := CURRENT_DATE;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour les insertions et mises à jour
CREATE TRIGGER enforce_draft_invoice_rules_trigger
    BEFORE INSERT OR UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_draft_invoice_rules();

-- Nettoyer une dernière fois les factures brouillon existantes
UPDATE public.invoices 
SET 
    invoice_number = NULL,
    date = NULL,
    updated_at = now()
WHERE statut = 'brouillon' 
    AND (invoice_number IS NOT NULL OR date IS NOT NULL);