-- Corriger la logique pour que les factures en brouillon n'aient pas de numéro ni de date automatique

-- Supprimer les anciens triggers problématiques
DROP TRIGGER IF EXISTS invoice_auto_number_trigger ON invoices;
DROP TRIGGER IF EXISTS assign_invoice_number_trigger ON invoices;

-- Créer un nouveau trigger qui n'assigne des numéros QUE lors de la validation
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

-- Créer le trigger sur UPDATE seulement
CREATE TRIGGER invoice_validation_number_trigger
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION assign_invoice_number_on_validation();

-- Nettoyer les factures en brouillon existantes (supprimer les numéros et dates)
UPDATE invoices 
SET invoice_number = NULL, 
    date = NULL,
    updated_at = now()
WHERE statut = 'brouillon';

-- Mettre à jour la fonction de validation pour assigner correctement les numéros
CREATE OR REPLACE FUNCTION public.validate_invoice_with_number_clean(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
  org_id UUID;
  configured_next_number INTEGER;
  sequence_exists BOOLEAN;
BEGIN
  -- Vérifier que la facture existe et est en brouillon
  SELECT organization_id INTO org_id
  FROM public.invoices 
  WHERE id = invoice_id 
  AND statut = 'brouillon'
  AND organization_id = get_user_organization_id();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Facture introuvable ou déjà validée';
  END IF;
  
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
  -- Récupérer le numéro configuré depuis document_numberings
  SELECT COALESCE(next_number, 1) INTO configured_next_number
  FROM public.document_numberings
  WHERE organization_id = org_id 
    AND document_type = 'invoice';
  
  -- Si pas de configuration trouvée, utiliser 1 par défaut
  IF configured_next_number IS NULL THEN
    configured_next_number := 1;
  END IF;
  
  -- Vérifier si une séquence existe déjà pour cette année
  SELECT EXISTS(
    SELECT 1 FROM public.numbering_sequences 
    WHERE organization_id = org_id 
    AND document_type = 'invoice' 
    AND year = current_year 
    AND month IS NULL
  ) INTO sequence_exists;
  
  IF NOT sequence_exists THEN
    INSERT INTO public.numbering_sequences (
      organization_id, 
      document_type, 
      year, 
      month, 
      current_number
    )
    VALUES (
      org_id,
      'invoice',
      current_year,
      NULL,
      configured_next_number - 1
    );
  END IF;
  
  -- Incrémenter et récupérer le nouveau numéro
  UPDATE public.numbering_sequences 
  SET current_number = current_number + 1,
      updated_at = now()
  WHERE organization_id = org_id 
  AND document_type = 'invoice' 
  AND year = current_year 
  AND month IS NULL
  RETURNING current_number INTO next_number;
  
  -- Générer le numéro formaté
  new_invoice_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
  
  -- Vérifier qu'aucune autre facture n'a ce numéro
  WHILE EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE invoice_number = new_invoice_number 
    AND organization_id = org_id
    AND id != invoice_id
  ) LOOP
    UPDATE public.numbering_sequences 
    SET current_number = current_number + 1,
        updated_at = now()
    WHERE organization_id = org_id 
    AND document_type = 'invoice' 
    AND year = current_year 
    AND month IS NULL
    RETURNING current_number INTO next_number;
    
    new_invoice_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
  END LOOP;
  
  -- Mettre à jour la facture avec le numéro, la date et passer au statut validée
  UPDATE public.invoices 
  SET statut = 'validee',
      invoice_number = new_invoice_number,
      date = CURRENT_DATE,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$$;