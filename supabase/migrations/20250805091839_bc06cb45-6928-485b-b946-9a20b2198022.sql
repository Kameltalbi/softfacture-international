-- Corriger temporairement le problème de duplication de numéros de facture
-- en récupérant votre organisation et réparant la séquence manuellement

DO $$
DECLARE
  org_id_var UUID;
  current_year INTEGER := EXTRACT(year FROM CURRENT_DATE);
  max_existing_number INTEGER;
BEGIN
  -- Trouver l'organisation de l'utilisateur actuel
  SELECT organization_id INTO org_id_var
  FROM public.profiles 
  WHERE user_id = auth.uid() 
  LIMIT 1;
  
  IF org_id_var IS NOT NULL THEN
    -- Trouver le plus grand numéro de facture existant pour 2025
    SELECT COALESCE(
      MAX(
        CASE 
          WHEN invoice_number ~ '^F2025-[0-9]{4}$' 
          THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
          ELSE 0 
        END
      ), 
      0
    ) INTO max_existing_number
    FROM public.invoices 
    WHERE organization_id = org_id_var
    AND EXTRACT(year FROM COALESCE(date, created_at)) = current_year;
    
    -- Insérer ou mettre à jour la séquence pour cette organisation
    INSERT INTO public.numbering_sequences (
      organization_id, 
      document_type, 
      year, 
      month, 
      current_number
    )
    VALUES (
      org_id_var,
      'invoice',
      current_year,
      NULL,
      max_existing_number
    )
    ON CONFLICT (organization_id, document_type, year, month)
    DO UPDATE SET 
      current_number = GREATEST(public.numbering_sequences.current_number, max_existing_number),
      updated_at = now();
      
    RAISE NOTICE 'Séquence réparée pour organisation % : prochain numéro sera F%-% ', 
      org_id_var, current_year, LPAD((max_existing_number + 1)::TEXT, 4, '0');
  END IF;
END $$;