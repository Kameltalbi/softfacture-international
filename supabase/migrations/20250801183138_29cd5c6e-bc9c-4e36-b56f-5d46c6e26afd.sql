-- Final batch of function security fixes - Complete the remaining vulnerable functions

-- Fix validate_invoice function
CREATE OR REPLACE FUNCTION public.validate_invoice(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  PERFORM public.validate_invoice_with_number(invoice_id);
END;
$function$;

-- Fix validate_invoice_with_number function
CREATE OR REPLACE FUNCTION public.validate_invoice_with_number(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  invoice_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
  org_id UUID;
  invoice_date DATE;
  configured_next_number INTEGER;
  sequence_exists BOOLEAN;
BEGIN
  -- Vérifier que la facture existe et est en brouillon
  SELECT organization_id, date INTO org_id, invoice_date
  FROM public.invoices 
  WHERE id = invoice_id 
  AND statut = 'brouillon'
  AND organization_id = public.get_user_organization_id();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Facture introuvable ou déjà validée';
  END IF;
  
  -- ✅ Utiliser l'année de la date de facture pour la numérotation
  invoice_year := EXTRACT(year FROM COALESCE(invoice_date, CURRENT_DATE));
  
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
    AND year = invoice_year 
    AND month IS NULL
  ) INTO sequence_exists;
  
  IF NOT sequence_exists THEN
    -- Première facture de l'année : utiliser configured_next_number - 1 pour que la première facture soit configured_next_number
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
      invoice_year,
      NULL,
      configured_next_number - 1  -- On met -1 car on va incrémenter juste après
    );
  END IF;
  
  -- Incrémenter et récupérer le nouveau numéro
  UPDATE public.numbering_sequences 
  SET current_number = current_number + 1,
      updated_at = now()
  WHERE organization_id = org_id 
  AND document_type = 'invoice' 
  AND year = invoice_year 
  AND month IS NULL
  RETURNING current_number INTO next_number;
  
  -- Générer le numéro formaté avec l'année de la facture
  new_invoice_number := 'F' || invoice_year || '-' || LPAD(next_number::TEXT, 4, '0');
  
  -- Vérifier qu'aucune autre facture n'a ce numéro (sécurité supplémentaire)
  WHILE EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE invoice_number = new_invoice_number 
    AND organization_id = org_id
    AND id != invoice_id
  ) LOOP
    -- Si le numéro existe déjà, incrémenter et réessayer
    UPDATE public.numbering_sequences 
    SET current_number = current_number + 1,
        updated_at = now()
    WHERE organization_id = org_id 
    AND document_type = 'invoice' 
    AND year = invoice_year 
    AND month IS NULL
    RETURNING current_number INTO next_number;
    
    new_invoice_number := 'F' || invoice_year || '-' || LPAD(next_number::TEXT, 4, '0');
  END LOOP;
  
  -- Mettre à jour la facture avec le numéro et passer au statut validée
  UPDATE public.invoices 
  SET statut = 'validee',
      invoice_number = new_invoice_number,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = public.get_user_organization_id();
END;
$function$;

-- Fix convert_all_invoices_to_draft function
CREATE OR REPLACE FUNCTION public.convert_all_invoices_to_draft(org_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  updated_count INTEGER;
BEGIN
  -- Vérifier que l'organisation existe
  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = org_id) THEN
    RAISE EXCEPTION 'Organisation non trouvée: %', org_id;
  END IF;
  
  -- Mettre toutes les factures en brouillon pour permettre l'édition
  UPDATE public.invoices 
  SET statut = 'brouillon',
      -- Garder le numéro et la date pour référence mais permettre l'édition
      updated_at = now()
  WHERE organization_id = org_id
  AND statut != 'brouillon';
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RETURN format('Conversion terminée : %s factures converties en brouillon pour l''organisation %s', 
                updated_count, org_id);
END;
$function$;

-- Fix update_invoice_amounts function
CREATE OR REPLACE FUNCTION public.update_invoice_amounts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Update the invoice amount_paid
  UPDATE public.invoices 
  SET amount_paid = (
    SELECT COALESCE(SUM(amount), 0) 
    FROM public.payments 
    WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id)
  ),
  status = CASE 
    WHEN (
      SELECT COALESCE(SUM(amount), 0) 
      FROM public.payments 
      WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id)
    ) >= total_amount THEN 'paid'
    WHEN (
      SELECT COALESCE(SUM(amount), 0) 
      FROM public.payments 
      WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id)
    ) > 0 THEN 'partially_paid'
    ELSE 'sent'
  END,
  updated_at = now()
  WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- Fix repair_invoice_sequence function
CREATE OR REPLACE FUNCTION public.repair_invoice_sequence(org_id uuid, target_year integer DEFAULT NULL::integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  year_to_repair INTEGER;
  max_invoice_num INTEGER;
  starting_number INTEGER;
  result_msg TEXT;
BEGIN
  year_to_repair := COALESCE(target_year, EXTRACT(year FROM CURRENT_DATE));
  
  -- Récupérer le numéro de départ configuré
  SELECT COALESCE(next_number, 1) INTO starting_number
  FROM public.document_numberings
  WHERE organization_id = org_id 
    AND document_type = 'invoice';
  
  IF starting_number IS NULL THEN
    starting_number := 1;
  END IF;
  
  -- Trouver le plus grand numéro de facture existant pour cette année
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN invoice_number ~ '^F[0-9]{4}-[0-9]{4}$' 
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ), 
    starting_number - 1  -- Si aucune facture, utiliser starting_number - 1 pour que la prochaine soit starting_number
  )
  INTO max_invoice_num
  FROM public.invoices 
  WHERE organization_id = org_id
  AND EXTRACT(year FROM date) = year_to_repair
  AND NOT est_annulee;
  
  -- S'assurer que max_invoice_num n'est pas inférieur au starting_number - 1
  max_invoice_num := GREATEST(max_invoice_num, starting_number - 1);
  
  -- Mettre à jour la séquence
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
    year_to_repair,
    NULL,
    max_invoice_num
  )
  ON CONFLICT (organization_id, document_type, year, month)
  DO UPDATE SET 
    current_number = GREATEST(public.numbering_sequences.current_number, max_invoice_num),
    updated_at = now();
  
  result_msg := 'Séquence réparée pour ' || org_id || ' année ' || year_to_repair || 
                '. Prochain numéro: F' || year_to_repair || '-' || LPAD((max_invoice_num + 1)::TEXT, 4, '0') ||
                ' (numéro de départ configuré: ' || starting_number || ')';
  
  RETURN result_msg;
END;
$function$;