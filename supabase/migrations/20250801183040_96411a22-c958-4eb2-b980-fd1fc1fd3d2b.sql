-- Continue fixing remaining functions with unsafe search paths - Batch 4

-- Fix repair_invoice_numbering function
CREATE OR REPLACE FUNCTION public.repair_invoice_numbering(org_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
    max_invoice_num INTEGER;
    expected_next INTEGER;
BEGIN
    -- Get the highest invoice number for this organization
    SELECT COALESCE(
        MAX(
            CASE 
                WHEN invoice_number ~ '^F2025-[0-9]{4}$' 
                THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
                ELSE 0 
            END
        ), 
        0
    ) INTO max_invoice_num
    FROM public.invoices 
    WHERE organization_id = org_id
    AND NOT est_annulee;
    
    expected_next := max_invoice_num + 1;
    
    -- Update the sequence to the correct next number
    UPDATE public.document_sequences 
    SET next_number = expected_next,
        updated_at = now()
    WHERE organization_id = org_id 
      AND document_type = 'invoice';
    
    RETURN 'Fixed: Next invoice will be F2025-' || LPAD(expected_next::TEXT, 4, '0');
END;
$function$;

-- Fix auto_generate_invoice_number function
CREATE OR REPLACE FUNCTION public.auto_generate_invoice_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
    -- Si aucun numéro n'est fourni, le générer automatiquement
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number := public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Fix cancel_invoice function
CREATE OR REPLACE FUNCTION public.cancel_invoice(invoice_id uuid, motif text DEFAULT 'Facture annulée'::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Vérifier que la facture existe et peut être annulée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'brouillon'
    AND organization_id = public.get_user_organization_id()
    AND est_annulee = false
  ) THEN
    RAISE EXCEPTION 'Seules les factures en brouillon peuvent être annulées';
  END IF;
  
  -- Marquer la facture comme annulée avec un nouveau statut
  UPDATE public.invoices 
  SET est_annulee = true,
      statut = 'annulee',
      notes = COALESCE(notes || E'\n\n', '') || 'ANNULÉE: ' || motif,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = public.get_user_organization_id();
END;
$function$;

-- Fix check_invoice_sequence_integrity function
CREATE OR REPLACE FUNCTION public.check_invoice_sequence_integrity(org_id uuid, check_year integer DEFAULT NULL::integer)
RETURNS TABLE(year integer, expected_count integer, actual_count integer, missing_numbers text[], has_gaps boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  year_to_check INTEGER;
  max_num INTEGER;
  i INTEGER;
  missing_nums TEXT[] := '{}';
BEGIN
  year_to_check := COALESCE(check_year, EXTRACT(year FROM CURRENT_DATE));
  
  -- Obtenir le nombre maximum pour cette année
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN invoice_number ~ '^F[0-9]{4}-[0-9]{4}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ), 
    0
  )
  INTO max_num
  FROM public.invoices 
  WHERE organization_id = org_id
  AND EXTRACT(year FROM date) = year_to_check
  AND NOT est_annulee;
  
  -- Vérifier les numéros manquants
  FOR i IN 1..max_num LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.invoices 
      WHERE organization_id = org_id
      AND invoice_number = 'F' || year_to_check || '-' || LPAD(i::TEXT, 4, '0')
      AND NOT est_annulee
    ) THEN
      missing_nums := array_append(missing_nums, 'F' || year_to_check || '-' || LPAD(i::TEXT, 4, '0'));
    END IF;
  END LOOP;
  
  RETURN QUERY SELECT 
    year_to_check,
    max_num,
    (SELECT COUNT(*)::INTEGER FROM public.invoices 
     WHERE organization_id = org_id 
     AND EXTRACT(year FROM date) = year_to_check 
     AND NOT est_annulee),
    missing_nums,
    array_length(missing_nums, 1) > 0;
END;
$function$;

-- Fix repair_and_clean_sequence function
CREATE OR REPLACE FUNCTION public.repair_and_clean_sequence(org_id uuid, doc_type text, target_year integer DEFAULT NULL::integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  year_to_repair INTEGER;
  max_invoice_num INTEGER;
  configured_start INTEGER;
  result_msg TEXT;
BEGIN
  year_to_repair := COALESCE(target_year, EXTRACT(year FROM CURRENT_DATE));
  
  -- Supprimer tous les doublons pour cette organisation/type/année
  DELETE FROM public.numbering_sequences 
  WHERE organization_id = org_id 
  AND document_type = doc_type 
  AND year = year_to_repair
  AND month IS NULL;
  
  -- Récupérer le numéro de départ configuré
  SELECT COALESCE(next_number, 1) INTO configured_start
  FROM public.document_numberings
  WHERE organization_id = org_id 
    AND document_type = doc_type;
  
  IF configured_start IS NULL THEN
    configured_start := 1;
  END IF;
  
  -- Trouver le plus grand numéro existant
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN invoice_number ~ '^F[0-9]{4}-[0-9]{4}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ), 
    configured_start - 1
  )
  INTO max_invoice_num
  FROM public.invoices 
  WHERE organization_id = org_id
  AND EXTRACT(year FROM date) = year_to_repair
  AND NOT est_annulee;
  
  -- S'assurer que le numéro n'est pas en dessous du configured_start - 1
  max_invoice_num := GREATEST(max_invoice_num, configured_start - 1);
  
  -- Créer une nouvelle séquence propre
  INSERT INTO public.numbering_sequences (
    organization_id, 
    document_type, 
    year, 
    month, 
    current_number
  ) VALUES (
    org_id,
    doc_type,
    year_to_repair,
    NULL,
    max_invoice_num
  );
  
  result_msg := 'Séquence nettoyée et réparée pour ' || org_id || ' année ' || year_to_repair || 
                '. Prochain numéro: F' || year_to_repair || '-' || LPAD((max_invoice_num + 1)::TEXT, 4, '0');
  
  RETURN result_msg;
END;
$function$;