-- Amélioration de la numérotation séquentielle stricte
-- Supprimer l'ancien trigger
DROP TRIGGER IF EXISTS auto_generate_invoice_number ON public.invoices;

-- Créer une fonction améliorée pour la numérotation strictement séquentielle
CREATE OR REPLACE FUNCTION public.generate_sequential_invoice_number()
RETURNS TRIGGER AS $$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
  org_id UUID;
BEGIN
  -- Si un numéro est déjà fourni, ne pas le modifier
  IF NEW.invoice_number IS NOT NULL AND NEW.invoice_number != '' THEN
    RETURN NEW;
  END IF;
  
  org_id := NEW.organization_id;
  current_year := EXTRACT(year FROM COALESCE(NEW.date, CURRENT_DATE));
  
  -- Verrouiller la ligne de séquence pour éviter les conflits de concurrence
  -- Utiliser SELECT ... FOR UPDATE pour garantir l'atomicité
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
    NULL, -- Pas de mois pour le format annuel
    1
  )
  ON CONFLICT (organization_id, document_type, year, month)
  DO UPDATE SET 
    current_number = numbering_sequences.current_number + 1,
    updated_at = now()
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
$$ LANGUAGE plpgsql;

-- Créer le nouveau trigger
CREATE TRIGGER generate_sequential_invoice_number_trigger
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_sequential_invoice_number();

-- Fonction pour réinitialiser/réparer la séquence si nécessaire
CREATE OR REPLACE FUNCTION public.repair_invoice_sequence(org_id UUID, target_year INTEGER DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
  year_to_repair INTEGER;
  max_invoice_num INTEGER;
  current_seq INTEGER;
  result_msg TEXT;
BEGIN
  year_to_repair := COALESCE(target_year, EXTRACT(year FROM CURRENT_DATE));
  
  -- Trouver le plus grand numéro de facture existant pour cette année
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
  INTO max_invoice_num
  FROM public.invoices 
  WHERE organization_id = org_id
  AND EXTRACT(year FROM date) = year_to_repair
  AND NOT est_annulee;
  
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
                '. Prochain numéro: F' || year_to_repair || '-' || LPAD((max_invoice_num + 1)::TEXT, 4, '0');
  
  RETURN result_msg;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier l'intégrité de la séquence
CREATE OR REPLACE FUNCTION public.check_invoice_sequence_integrity(org_id UUID, check_year INTEGER DEFAULT NULL)
RETURNS TABLE(
  year INTEGER,
  expected_count INTEGER,
  actual_count INTEGER,
  missing_numbers TEXT[],
  has_gaps BOOLEAN
) AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;