-- Corriger la fonction get_next_document_number pour utiliser le next_number depuis document_numberings

CREATE OR REPLACE FUNCTION public.get_next_document_number(p_organization_id uuid, p_document_type text, p_reset_frequency text, p_prefix text, p_format text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_year INTEGER := EXTRACT(year FROM now());
  v_month INTEGER := EXTRACT(month FROM now());
  v_current_number INTEGER;
  v_next_number INTEGER;
  v_formatted_number TEXT;
  v_month_for_sequence INTEGER := NULL;
  v_initial_number INTEGER;
BEGIN
  -- Déterminer si on a besoin du mois dans la séquence
  IF p_reset_frequency = 'monthly' THEN
    v_month_for_sequence := v_month;
  END IF;
  
  -- Récupérer le numéro de départ depuis document_numberings
  SELECT next_number INTO v_initial_number
  FROM public.document_numberings
  WHERE organization_id = p_organization_id 
    AND document_type = p_document_type;
  
  -- Si pas trouvé, utiliser 1 par défaut
  IF v_initial_number IS NULL THEN
    v_initial_number := 1;
  END IF;
  
  -- Insérer ou mettre à jour la séquence de façon atomique
  INSERT INTO public.numbering_sequences (
    organization_id, 
    document_type, 
    year, 
    month, 
    current_number
  )
  VALUES (
    p_organization_id,
    p_document_type,
    v_year,
    v_month_for_sequence,
    v_initial_number
  )
  ON CONFLICT (organization_id, document_type, year, month)
  DO UPDATE SET 
    current_number = numbering_sequences.current_number + 1,
    updated_at = now()
  RETURNING current_number INTO v_current_number;
  
  -- Générer le numéro formaté selon le format choisi
  CASE p_format
    WHEN 'yearly' THEN
      v_formatted_number := p_prefix || v_year || '-' || LPAD(v_current_number::TEXT, 4, '0');
    WHEN 'monthly' THEN
      v_formatted_number := p_prefix || v_year || LPAD(v_month::TEXT, 2, '0') || '-' || LPAD(v_current_number::TEXT, 3, '0');
    WHEN 'incremental' THEN
      v_formatted_number := p_prefix || LPAD(v_current_number::TEXT, 4, '0');
    ELSE
      -- Format par défaut
      v_formatted_number := p_prefix || v_year || '-' || LPAD(v_current_number::TEXT, 4, '0');
  END CASE;
  
  RETURN v_formatted_number;
END;
$function$;