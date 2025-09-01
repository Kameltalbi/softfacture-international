-- Supprimer la contrainte d'unicité sur le nom d'organisation qui cause le problème
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS unique_organization_name;

-- Corriger la fonction handle_new_user pour éviter les doublons de nom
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
  org_plan := COALESCE(new.raw_user_meta_data ->> 'plan', 'essential');
  user_first_name := COALESCE(new.raw_user_meta_data ->> 'first_name', '');
  user_last_name := COALESCE(new.raw_user_meta_data ->> 'last_name', '');
  
  RAISE LOG 'handle_new_user: Creating org with unique name: %', org_name;
  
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
  
  -- Initialiser les paramètres de numérotation
  PERFORM public.initialize_document_numberings(org_id);
  
  RAISE LOG 'handle_new_user: Success for user %', new.id;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RAISE LOG 'handle_new_user: ERROR - SQLSTATE: %, SQLERRM: %', SQLSTATE, SQLERRM;
  RAISE EXCEPTION 'Erreur lors de la création du profil utilisateur: %', SQLERRM;
END;
$function$;