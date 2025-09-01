-- Créer ou remplacer la fonction pour générer les numéros de documents
CREATE OR REPLACE FUNCTION public.get_next_document_number(
  p_organization_id uuid,
  p_document_type text,
  p_reset_frequency text,
  p_prefix text,
  p_format text
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  formatted_number TEXT;
  existing_count INTEGER;
BEGIN
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
  -- Récupérer et incrémenter le numéro suivant dans document_numberings
  UPDATE public.document_numberings 
  SET next_number = next_number + 1,
      updated_at = now()
  WHERE organization_id = p_organization_id 
    AND document_type = p_document_type
  RETURNING next_number INTO next_number;
  
  -- Si aucune configuration n'existe, créer une nouvelle
  IF next_number IS NULL THEN
    INSERT INTO public.document_numberings (
      organization_id,
      document_type,
      prefix,
      format,
      next_number,
      reset_frequency
    ) VALUES (
      p_organization_id,
      p_document_type,
      p_prefix,
      p_format,
      2, -- Commencer à 2 car on va retourner 1
      p_reset_frequency
    );
    next_number := 1;
  END IF;
  
  -- Générer le numéro formaté selon le format
  IF p_format = 'yearly' THEN
    formatted_number := p_prefix || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
  ELSE
    formatted_number := p_prefix || LPAD(next_number::TEXT, 4, '0');
  END IF;
  
  -- Vérifier l'unicité pour les avoirs et ajuster si nécessaire
  IF p_document_type = 'credit_note' THEN
    SELECT COUNT(*) INTO existing_count
    FROM public.credit_notes 
    WHERE organization_id = p_organization_id 
      AND credit_note_number = formatted_number;
    
    -- Si le numéro existe déjà, incrémenter jusqu'à trouver un numéro libre
    WHILE existing_count > 0 LOOP
      UPDATE public.document_numberings 
      SET next_number = next_number + 1,
          updated_at = now()
      WHERE organization_id = p_organization_id 
        AND document_type = p_document_type
      RETURNING next_number INTO next_number;
      
      IF p_format = 'yearly' THEN
        formatted_number := p_prefix || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
      ELSE
        formatted_number := p_prefix || LPAD(next_number::TEXT, 4, '0');
      END IF;
      
      SELECT COUNT(*) INTO existing_count
      FROM public.credit_notes 
      WHERE organization_id = p_organization_id 
        AND credit_note_number = formatted_number;
    END LOOP;
  END IF;
  
  RETURN formatted_number;
END;
$$;