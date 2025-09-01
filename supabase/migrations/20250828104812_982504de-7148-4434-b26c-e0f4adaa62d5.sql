-- Mettre à jour la fonction handle_new_user avec le bon symbole DT
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  org_id uuid;
  org_name text;
  org_plan text;
  user_first_name text;
  user_last_name text;
  base_name text;
  counter integer := 0;
  unique_name text;
  tnd_currency_id uuid;
BEGIN
  -- Log de debug
  RAISE LOG 'handle_new_user: Processing user %', new.id;
  
  -- Extraire les informations avec valeurs par défaut sécurisées
  base_name := COALESCE(
    new.raw_user_meta_data ->> 'organization_name',
    new.raw_user_meta_data ->> 'companyName',
    'Organisation ' || substring(new.email from 1 for position('@' in new.email) - 1)
  );
  
  -- Générer un nom unique en ajoutant un suffixe si nécessaire
  unique_name := base_name;
  WHILE EXISTS (SELECT 1 FROM organizations WHERE name = unique_name) LOOP
    counter := counter + 1;
    unique_name := base_name || ' (' || counter || ')';
  END LOOP;
  
  org_name := unique_name;
  -- S'assurer que le plan est toujours valide
  org_plan := CASE 
    WHEN COALESCE(new.raw_user_meta_data ->> 'plan', 'essential') IN ('essential', 'pro', 'enterprise') 
    THEN COALESCE(new.raw_user_meta_data ->> 'plan', 'essential')
    ELSE 'essential'
  END;
  
  user_first_name := COALESCE(new.raw_user_meta_data ->> 'first_name', '');
  user_last_name := COALESCE(new.raw_user_meta_data ->> 'last_name', '');
  
  RAISE LOG 'handle_new_user: Creating org with unique name: % and plan: %', org_name, org_plan;
  
  -- Créer l'organisation avec le nom unique
  INSERT INTO public.organizations (
    name, 
    plan, 
    subscription_start, 
    status
  )
  VALUES (
    org_name, 
    org_plan, 
    CURRENT_DATE,
    'active'
  )
  RETURNING id INTO org_id;
  
  RAISE LOG 'handle_new_user: Created organization %', org_id;
  
  -- Créer le profil utilisateur
  INSERT INTO public.profiles (
    user_id, 
    email, 
    first_name, 
    last_name, 
    organization_id,
    role
  )
  VALUES (
    new.id,
    new.email,
    user_first_name,
    user_last_name,
    org_id,
    'admin'
  );
  
  RAISE LOG 'handle_new_user: Created profile for user %', new.id;
  
  -- Créer les devises par défaut (Tunisie d'abord)
  -- Créer le Dinar Tunisien comme devise primaire avec symbole DT
  INSERT INTO public.currencies (
    organization_id,
    code,
    symbol,
    name,
    decimal_places,
    is_primary
  )
  VALUES (
    org_id,
    'TND',
    'DT',
    'Dinar Tunisien',
    3,
    true
  )
  RETURNING id INTO tnd_currency_id;
  
  -- Créer l'Euro comme devise secondaire
  INSERT INTO public.currencies (
    organization_id,
    code,
    symbol,
    name,
    decimal_places,
    is_primary
  )
  VALUES (
    org_id,
    'EUR',
    '€',
    'Euro',
    2,
    false
  );
  
  -- Créer le Dollar comme devise tertiaire
  INSERT INTO public.currencies (
    organization_id,
    code,
    symbol,
    name,
    decimal_places,
    is_primary
  )
  VALUES (
    org_id,
    'USD',
    '$',
    'Dollar US',
    2,
    false
  );
  
  RAISE LOG 'handle_new_user: Created default currencies with TND as primary';
  
  -- Initialiser les paramètres de numérotation
  PERFORM public.initialize_document_numberings(org_id);
  
  -- Créer les paramètres globaux avec la devise TND par défaut
  INSERT INTO public.global_settings (
    organization_id,
    primary_currency,
    credit_default_currency_id,
    footer_content,
    footer_display,
    show_discount,
    show_fiscal_stamp,
    allow_negative_stock
  )
  VALUES (
    org_id,
    'TND',
    tnd_currency_id,
    'Merci de votre confiance',
    'all',
    true,
    true,
    false
  );
  
  RAISE LOG 'handle_new_user: Success for user %', new.id;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RAISE LOG 'handle_new_user: ERROR - SQLSTATE: %, SQLERRM: %', SQLSTATE, SQLERRM;
  RAISE EXCEPTION 'Erreur lors de la création du profil utilisateur: %', SQLERRM;
END;
$function$;

-- Mettre à jour les devises TND existantes pour utiliser le symbole DT
UPDATE public.currencies 
SET symbol = 'DT'
WHERE code = 'TND' AND symbol != 'DT';