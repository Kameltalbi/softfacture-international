-- Corriger la fonction handle_new_user pour gérer tous les cas d'erreur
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
BEGIN
  -- Log de debug
  RAISE LOG 'handle_new_user: Processing user %', new.id;
  RAISE LOG 'handle_new_user: Raw metadata: %', new.raw_user_meta_data;
  
  -- Extraire les informations avec valeurs par défaut sécurisées
  org_name := COALESCE(
    new.raw_user_meta_data ->> 'organization_name',
    new.raw_user_meta_data ->> 'companyName',
    'Organisation ' || substring(new.email from 1 for position('@' in new.email) - 1)
  );
  
  org_plan := COALESCE(new.raw_user_meta_data ->> 'plan', 'essential');
  user_first_name := COALESCE(new.raw_user_meta_data ->> 'first_name', '');
  user_last_name := COALESCE(new.raw_user_meta_data ->> 'last_name', '');
  
  RAISE LOG 'handle_new_user: Org name: %, Plan: %', org_name, org_plan;
  
  -- Créer une nouvelle organisation pour chaque nouvel utilisateur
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
  
  -- Créer le profil utilisateur lié à cette organisation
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
  
  -- Initialiser les paramètres de numérotation pour la nouvelle organisation
  PERFORM public.initialize_document_numberings(org_id);
  
  RAISE LOG 'handle_new_user: Initialized numberings for org %', org_id;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Logger l'erreur complète avec tous les détails
  RAISE LOG 'handle_new_user: ERROR - SQLSTATE: %, SQLERRM: %', SQLSTATE, SQLERRM;
  RAISE LOG 'handle_new_user: ERROR - User ID: %, Email: %', new.id, new.email;
  RAISE LOG 'handle_new_user: ERROR - Metadata: %', new.raw_user_meta_data;
  
  -- Relancer l'erreur pour que l'inscription échoue proprement
  RAISE EXCEPTION 'Erreur lors de la création du profil utilisateur: % (Code: %)', SQLERRM, SQLSTATE;
END;
$function$;