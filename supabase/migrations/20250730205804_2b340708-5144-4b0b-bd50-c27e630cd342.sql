-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS trg_assign_invoice_number ON public.invoices;

-- Créer une fonction simplifiée pour générer les numéros de facture
CREATE OR REPLACE FUNCTION assign_invoice_number()
RETURNS TRIGGER AS $$
DECLARE
    org_id UUID;
    seq RECORD;
    new_number TEXT;
    today DATE := CURRENT_DATE;
    year_part TEXT;
BEGIN
    -- Si un numéro est déjà fourni, ne pas le modifier
    IF NEW.invoice_number IS NOT NULL AND NEW.invoice_number != '' THEN
        RETURN NEW;
    END IF;
    
    org_id := NEW.organization_id;
    year_part := EXTRACT(year FROM today)::TEXT;
    
    -- Récupérer ou créer la séquence pour les factures
    SELECT * INTO seq
    FROM document_sequences
    WHERE organization_id = org_id AND document_type = 'invoice'
    FOR UPDATE;
    
    -- Si aucune séquence n'existe, la créer
    IF NOT FOUND THEN
        INSERT INTO document_sequences (
            organization_id, 
            document_type, 
            prefix, 
            suffix, 
            next_number,
            reset_period,
            last_reset_date
        ) VALUES (
            org_id, 
            'invoice', 
            'F' || year_part || '-',
            '',
            1,
            'yearly',
            today
        );
        
        -- Récupérer la nouvelle séquence
        SELECT * INTO seq
        FROM document_sequences
        WHERE organization_id = org_id AND document_type = 'invoice'
        FOR UPDATE;
    END IF;

    -- Reset annuel si nécessaire
    IF seq.reset_period = 'yearly' AND date_part('year', seq.last_reset_date) <> date_part('year', today) THEN
        UPDATE document_sequences
        SET next_number = 1,
            last_reset_date = today,
            prefix = 'F' || year_part || '-',
            updated_at = now()
        WHERE organization_id = org_id AND document_type = 'invoice';
        
        seq.next_number := 1;
        seq.prefix := 'F' || year_part || '-';
    END IF;

    -- Génération du numéro formaté
    new_number := COALESCE(seq.prefix, 'F' || year_part || '-') || 
                  lpad(seq.next_number::TEXT, 4, '0') || 
                  COALESCE(seq.suffix, '');

    -- Avancement du compteur
    UPDATE document_sequences
    SET next_number = seq.next_number + 1,
        updated_at = now()
    WHERE organization_id = org_id AND document_type = 'invoice';

    -- Assigner le numéro à la facture
    NEW.invoice_number := new_number;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour les factures
CREATE TRIGGER trg_assign_invoice_number
    BEFORE INSERT ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION assign_invoice_number();