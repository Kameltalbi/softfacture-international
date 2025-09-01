-- Fix the document number generation to avoid year duplication
CREATE OR REPLACE FUNCTION public.generate_document_number(org_id uuid, doc_type text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  config_record RECORD;
  next_num INTEGER;
  formatted_number TEXT;
  current_year INTEGER;
BEGIN
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
  -- Récupérer la configuration de numérotation
  SELECT * INTO config_record
  FROM public.document_numberings
  WHERE organization_id = org_id 
    AND document_type = doc_type;
  
  IF NOT FOUND THEN
    -- Créer une configuration par défaut si elle n'existe pas
    INSERT INTO public.document_numberings (
      organization_id,
      document_type,
      prefix,
      format,
      next_number,
      reset_frequency
    ) VALUES (
      org_id,
      doc_type,
      CASE 
        WHEN doc_type = 'invoice' THEN 'F'
        WHEN doc_type = 'quote' THEN 'DEVIS-'
        WHEN doc_type = 'credit_note' THEN 'AV-'
        WHEN doc_type = 'delivery_note' THEN 'BL-'
        ELSE 'DOC-'
      END,
      'yearly',
      1,
      'yearly'
    ) RETURNING * INTO config_record;
  END IF;
  
  next_num := config_record.next_number;
  
  -- Vérifier si le format nécessite une réinitialisation annuelle
  IF config_record.reset_frequency = 'yearly' AND 
     config_record.format = 'yearly' AND
     date_part('year', config_record.updated_at) < current_year THEN
    -- Réinitialiser le compteur pour la nouvelle année
    UPDATE public.document_numberings
    SET next_number = 1,
        updated_at = now()
    WHERE id = config_record.id;
    next_num := 1;
  END IF;
  
  -- Générer le numéro formaté selon le format configuré
  IF config_record.format = 'yearly' THEN
    -- Format avec année : PREFIX + ANNÉE + - + NUMÉRO
    formatted_number := config_record.prefix || current_year || '-' || LPAD(next_num::TEXT, 4, '0');
  ELSE
    -- Format simple : PREFIX + NUMÉRO
    formatted_number := config_record.prefix || LPAD(next_num::TEXT, 4, '0');
  END IF;
  
  -- Incrémenter le compteur
  UPDATE public.document_numberings
  SET next_number = next_number + 1,
      updated_at = now()
  WHERE id = config_record.id;
  
  RETURN formatted_number;
END;
$function$;