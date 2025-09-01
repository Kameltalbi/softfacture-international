-- Create the get_next_document_number function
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
AS $function$
DECLARE
  current_year INTEGER;
  next_num INTEGER;
  formatted_number TEXT;
BEGIN
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
  -- Get the next number from document_numberings
  SELECT COALESCE(dn.next_number, 1) INTO next_num
  FROM public.document_numberings dn
  WHERE dn.organization_id = p_organization_id 
    AND dn.document_type = p_document_type;
  
  -- If no config found, use 1
  IF next_num IS NULL THEN
    next_num := 1;
  END IF;
  
  -- Generate formatted number based on format
  IF p_format = 'yearly' THEN
    formatted_number := p_prefix || current_year || '-' || LPAD(next_num::TEXT, 4, '0');
  ELSE
    formatted_number := p_prefix || LPAD(next_num::TEXT, 4, '0');
  END IF;
  
  -- Update the next number in document_numberings
  UPDATE public.document_numberings 
  SET next_number = next_num + 1,
      updated_at = now()
  WHERE organization_id = p_organization_id 
    AND document_type = p_document_type;
  
  RETURN formatted_number;
END;
$function$;