-- Supprimer le trigger existant qui génère automatiquement les numéros
DROP TRIGGER IF EXISTS trigger_generate_sequential_invoice_number ON public.invoices;
DROP TRIGGER IF EXISTS trigger_assign_invoice_number ON public.invoices;

-- Modifier la fonction de validation pour attribuer le numéro lors de la validation
CREATE OR REPLACE FUNCTION public.validate_invoice_with_number(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
  org_id UUID;
  configured_next_number INTEGER;
  sequence_exists BOOLEAN;
BEGIN
  -- Vérifier que la facture existe et est en brouillon
  SELECT organization_id INTO org_id
  FROM public.invoices 
  WHERE id = invoice_id 
  AND statut = 'brouillon'
  AND organization_id = get_user_organization_id();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Facture introuvable ou déjà validée';
  END IF;
  
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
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
    AND id != invoice_id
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
  
  -- Mettre à jour la facture avec le numéro et passer au statut validée
  UPDATE public.invoices 
  SET statut = 'validee',
      invoice_number = new_invoice_number,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$function$;

-- Remplacer l'ancienne fonction validate_invoice par la nouvelle
DROP FUNCTION IF EXISTS public.validate_invoice(uuid);

-- Créer un alias pour la compatibilité
CREATE OR REPLACE FUNCTION public.validate_invoice(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  PERFORM validate_invoice_with_number(invoice_id);
END;
$function$;