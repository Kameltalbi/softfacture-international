-- Créer d'abord l'organisation si elle n'existe pas, puis créer le profil
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  org_id uuid;
  org_name text;
  org_plan text;
BEGIN
  -- Extraire les informations de l'organisation depuis les métadonnées
  org_name := COALESCE(new.raw_user_meta_data ->> 'companyName', 'Nouvelle Organisation');
  org_plan := COALESCE(new.raw_user_meta_data ->> 'plan', 'essential');
  
  -- Créer une nouvelle organisation pour chaque nouvel utilisateur
  INSERT INTO public.organizations (name, plan, subscription_start)
  VALUES (org_name, org_plan, CURRENT_DATE)
  RETURNING id INTO org_id;
  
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
    COALESCE(new.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(new.raw_user_meta_data ->> 'last_name', ''),
    org_id,
    'admin' -- Le premier utilisateur est administrateur de son organisation
  );
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Logger l'erreur et la relancer
  RAISE LOG 'Erreur dans handle_new_user: % - %', SQLSTATE, SQLERRM;
  RAISE;
END;
$$;