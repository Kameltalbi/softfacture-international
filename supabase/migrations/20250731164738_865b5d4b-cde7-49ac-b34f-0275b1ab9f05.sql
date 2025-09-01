-- Améliorer la fonction de génération de numéros avec une approche transactionnelle robuste
CREATE OR REPLACE FUNCTION public.generate_invoice_number_transaction(org_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_year INTEGER;
    next_number INTEGER;
    formatted_number TEXT;
BEGIN
    current_year := EXTRACT(year FROM CURRENT_DATE);
    
    -- Compter les factures validées pour cette année et cette organisation
    -- en utilisant un verrou pour éviter les doublons en cas de validation simultanée
    SELECT COUNT(*) + 1 INTO next_number
    FROM public.invoices 
    WHERE organization_id = org_id
    AND EXTRACT(year FROM COALESCE(date, created_at)) = current_year
    AND statut != 'brouillon'
    AND invoice_number IS NOT NULL
    FOR UPDATE;
    
    -- Générer le numéro formaté selon le standard recommandé
    formatted_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
    
    -- Vérifier qu'aucune facture n'a déjà ce numéro (sécurité supplémentaire)
    WHILE EXISTS (
        SELECT 1 FROM public.invoices 
        WHERE invoice_number = formatted_number 
        AND organization_id = org_id
    ) LOOP
        next_number := next_number + 1;
        formatted_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
    END LOOP;
    
    RETURN formatted_number;
END;
$$;

-- Mettre à jour la fonction de règles pour utiliser la nouvelle approche transactionnelle
CREATE OR REPLACE FUNCTION public.enforce_draft_invoice_rules()
RETURNS TRIGGER AS $$
BEGIN
    -- Si la facture est en brouillon, elle ne doit JAMAIS avoir de numéro ni de date
    IF NEW.statut = 'brouillon' THEN
        NEW.invoice_number := NULL;
        NEW.date := NULL;
    END IF;
    
    -- Si la facture passe de brouillon à validée, attribuer numéro et date de façon transactionnelle
    IF (OLD IS NULL OR OLD.statut = 'brouillon') AND NEW.statut = 'validee' THEN
        -- Utiliser la nouvelle fonction transactionnelle pour générer le numéro
        IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
            NEW.invoice_number := generate_invoice_number_transaction(NEW.organization_id);
        END IF;
        
        -- Attribuer la date du jour si pas définie
        IF NEW.date IS NULL THEN
            NEW.date := CURRENT_DATE;
        END IF;
    END IF;
    
    -- Si une facture validée repasse en brouillon, supprimer le numéro et la date
    IF OLD.statut != 'brouillon' AND NEW.statut = 'brouillon' THEN
        NEW.invoice_number := NULL;
        NEW.date := NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Ajouter un index unique sur invoice_number pour éviter les doublons
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_number_unique 
ON public.invoices (invoice_number) 
WHERE invoice_number IS NOT NULL;