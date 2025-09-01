-- Corriger la logique de génération séquentielle des numéros de facture
-- Cette fonction sera utilisée par le trigger pour générer automatiquement les numéros

CREATE OR REPLACE FUNCTION public.generate_sequential_invoice_number()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
  org_id UUID;
  configured_next_number INTEGER;
  sequence_exists BOOLEAN;
BEGIN
  -- Si un numéro est déjà fourni, ne pas le modifier
  IF NEW.invoice_number IS NOT NULL AND NEW.invoice_number != '' THEN
    RETURN NEW;
  END IF;
  
  org_id := NEW.organization_id;
  current_year := EXTRACT(year FROM COALESCE(NEW.date, CURRENT_DATE));
  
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
      current_year,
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
  AND year = current_year 
  AND month IS NULL
  RETURNING current_number INTO next_number;
  
  -- Générer le numéro formaté
  new_invoice_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
  
  -- Vérifier qu'aucune autre facture n'a ce numéro (sécurité supplémentaire)
  WHILE EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE invoice_number = new_invoice_number 
    AND organization_id = org_id
    AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) LOOP
    -- Si le numéro existe déjà, incrémenter et réessayer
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
  
  NEW.invoice_number := new_invoice_number;
  
  RETURN NEW;
END;
$function$;

-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS trigger_generate_invoice_number ON public.invoices;

-- Créer le nouveau trigger
CREATE TRIGGER trigger_generate_invoice_number
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION generate_sequential_invoice_number();

-- Fonction pour réparer les séquences existantes
CREATE OR REPLACE FUNCTION public.repair_invoice_sequence(org_id uuid, target_year integer DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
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
    current_number = GREATEST(numbering_sequences.current_number, max_invoice_num),
    updated_at = now();
  
  result_msg := 'Séquence réparée pour ' || org_id || ' année ' || year_to_repair || 
                '. Prochain numéro: F' || year_to_repair || '-' || LPAD((max_invoice_num + 1)::TEXT, 4, '0') ||
                ' (numéro de départ configuré: ' || starting_number || ')';
  
  RETURN result_msg;
END;
$function$;

-- Réparer automatiquement les séquences pour toutes les organisations
DO $$
DECLARE
  org_record RECORD;
  repair_result TEXT;
BEGIN
  FOR org_record IN 
    SELECT DISTINCT organization_id 
    FROM public.invoices 
    WHERE EXTRACT(year FROM date) = 2025
  LOOP
    SELECT repair_invoice_sequence(org_record.organization_id, 2025) INTO repair_result;
    RAISE LOG 'Réparation: %', repair_result;
  END LOOP;
END $$;