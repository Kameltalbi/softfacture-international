-- Étape 1: Modifier la contrainte de la colonne date pour permettre NULL pour les brouillons
ALTER TABLE invoices ALTER COLUMN date DROP NOT NULL;

-- Étape 2: Nettoyer les factures en brouillon existantes (supprimer les numéros et dates)
UPDATE invoices 
SET invoice_number = NULL, 
    date = NULL,
    updated_at = now()
WHERE statut = 'brouillon';

-- Étape 3: Supprimer les anciens triggers problématiques
DROP TRIGGER IF EXISTS invoice_auto_number_trigger ON invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_trigger ON invoices;

-- Étape 4: Créer un nouveau trigger qui n'assigne des numéros QUE lors de la validation
CREATE OR REPLACE FUNCTION public.assign_invoice_number_on_validation()
RETURNS TRIGGER AS $$
DECLARE
    org_id UUID;
    new_number TEXT;
BEGIN
    -- Si la facture passe de 'brouillon' à 'validee' et n'a pas encore de numéro
    IF OLD.statut = 'brouillon' AND NEW.statut = 'validee' AND (NEW.invoice_number IS NULL OR NEW.invoice_number = '') THEN
        org_id := NEW.organization_id;
        
        -- Générer le numéro en utilisant la fonction existante
        new_number := generate_document_number(org_id, 'invoice');
        
        NEW.invoice_number := new_number;
        
        -- Assigner la date du jour si pas déjà définie
        IF NEW.date IS NULL THEN
            NEW.date := CURRENT_DATE;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Étape 5: Créer le trigger sur UPDATE seulement
CREATE TRIGGER invoice_validation_number_trigger
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION assign_invoice_number_on_validation();