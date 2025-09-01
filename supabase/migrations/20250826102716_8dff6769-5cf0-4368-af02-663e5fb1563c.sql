-- Vérifier les contraintes existantes sur la table organizations
SELECT conname, pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE t.relname = 'organizations' AND n.nspname = 'public';

-- Supprimer la contrainte problématique si elle existe
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        WHERE t.relname = 'organizations' 
        AND n.nspname = 'public'
        AND c.conname = 'organizations_plan_check'
    ) THEN
        ALTER TABLE public.organizations DROP CONSTRAINT organizations_plan_check;
        RAISE NOTICE 'Contrainte organizations_plan_check supprimée';
    END IF;
END $$;

-- Ajouter une contrainte mise à jour qui accepte les valeurs correctes
ALTER TABLE public.organizations 
ADD CONSTRAINT organizations_plan_check 
CHECK (plan IN ('essential', 'pro', 'enterprise'));

-- Vérifier que la fonction handle_new_user utilise des valeurs valides
-- Mettre à jour la fonction pour s'assurer qu'elle utilise des plans valides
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
  
  -- Initialiser les paramètres de numérotation
  PERFORM public.initialize_document_numberings(org_id);
  
  RAISE LOG 'handle_new_user: Success for user %', new.id;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RAISE LOG 'handle_new_user: ERROR - SQLSTATE: %, SQLERRM: %', SQLSTATE, SQLERRM;
  RAISE EXCEPTION 'Erreur lors de la création du profil utilisateur: %', SQLERRM;
END;
$function$;