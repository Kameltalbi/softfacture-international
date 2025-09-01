-- Créer la fonction RPC générique pour générer les numéros de documents
CREATE OR REPLACE FUNCTION public.get_next_document_number(
  p_organization_id uuid,
  p_document_type text,
  p_reset_frequency text,
  p_prefix text,
  p_format text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  current_year INTEGER;
  current_month INTEGER;
  next_number INTEGER;
  sequence_record RECORD;
  new_document_number TEXT;
  should_reset BOOLEAN := false;
BEGIN
  current_year := EXTRACT(year FROM CURRENT_DATE);
  current_month := EXTRACT(month FROM CURRENT_DATE);
  
  -- Déterminer les colonnes year et month selon le reset_frequency
  IF p_reset_frequency = 'yearly' THEN
    -- Chercher ou créer la séquence pour cette année
    SELECT * INTO sequence_record
    FROM public.numbering_sequences
    WHERE organization_id = p_organization_id 
      AND document_type = p_document_type 
      AND year = current_year 
      AND month IS NULL
    FOR UPDATE;
    
    -- Si pas de séquence trouvée, la créer
    IF NOT FOUND THEN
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
        current_year,
        NULL,
        0
      )
      RETURNING * INTO sequence_record;
    END IF;
    
  ELSIF p_reset_frequency = 'monthly' THEN
    -- Chercher ou créer la séquence pour ce mois
    SELECT * INTO sequence_record
    FROM public.numbering_sequences
    WHERE organization_id = p_organization_id 
      AND document_type = p_document_type 
      AND year = current_year 
      AND month = current_month
    FOR UPDATE;
    
    -- Si pas de séquence trouvée, la créer
    IF NOT FOUND THEN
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
        current_year,
        current_month,
        0
      )
      RETURNING * INTO sequence_record;
    END IF;
    
  ELSE -- 'never' or other
    -- Chercher ou créer la séquence globale
    SELECT * INTO sequence_record
    FROM public.numbering_sequences
    WHERE organization_id = p_organization_id 
      AND document_type = p_document_type 
      AND year IS NULL 
      AND month IS NULL
    FOR UPDATE;
    
    -- Si pas de séquence trouvée, la créer
    IF NOT FOUND THEN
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
        NULL,
        NULL,
        0
      )
      RETURNING * INTO sequence_record;
    END IF;
  END IF;
  
  -- Incrémenter le numéro
  next_number := sequence_record.current_number + 1;
  
  -- Générer le numéro formaté selon le format
  IF p_format = 'yearly' THEN
    new_document_number := p_prefix || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
  ELSIF p_format = 'monthly' THEN
    new_document_number := p_prefix || current_year || LPAD(current_month::TEXT, 2, '0') || '-' || LPAD(next_number::TEXT, 4, '0');
  ELSE -- 'incremental'
    new_document_number := p_prefix || LPAD(next_number::TEXT, 4, '0');
  END IF;
  
  -- Mettre à jour la séquence
  UPDATE public.numbering_sequences 
  SET current_number = next_number,
      updated_at = now()
  WHERE id = sequence_record.id;
  
  RETURN new_document_number;
END;
$function$;

-- Créer aussi une fonction pour obtenir les paramètres d'un type de document
CREATE OR REPLACE FUNCTION public.get_document_numbering_config(
  p_organization_id uuid,
  p_document_type text
)
RETURNS TABLE(
  prefix text,
  format text,
  next_number integer,
  reset_frequency text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    dn.prefix,
    dn.format,
    dn.next_number,
    dn.reset_frequency
  FROM public.document_numberings dn
  WHERE dn.organization_id = p_organization_id 
    AND dn.document_type = p_document_type
  LIMIT 1;
END;
$function$;