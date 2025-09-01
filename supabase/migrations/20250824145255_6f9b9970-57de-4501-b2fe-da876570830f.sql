-- Fonction pour nettoyer les utilisateurs orphelins (présents dans auth.users mais pas dans profiles)
CREATE OR REPLACE FUNCTION cleanup_orphaned_auth_users()
RETURNS void
LANGUAGE plpgsql
SECURITY definer
AS $$
DECLARE
    user_record record;
BEGIN
    -- Identifier et supprimer les utilisateurs auth qui n'ont pas de profil
    FOR user_record IN 
        SELECT au.id, au.email, au.created_at
        FROM auth.users au
        LEFT JOIN public.profiles p ON au.id = p.user_id
        WHERE p.user_id IS NULL
        AND au.created_at > now() - interval '7 days' -- Seulement les utilisateurs récents
    LOOP
        -- Log l'action
        RAISE NOTICE 'Suppression utilisateur orphelin: % (%)', user_record.email, user_record.id;
        
        -- Supprimer l'utilisateur de auth.users (cascade aux sessions, etc.)
        DELETE FROM auth.users WHERE id = user_record.id;
    END LOOP;
END;
$$;

-- Exécuter la fonction de nettoyage
SELECT cleanup_orphaned_auth_users();

-- S'assurer que le trigger existe pour éviter ce problème à l'avenir
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY definer SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name, organization_id)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(new.raw_user_meta_data ->> 'last_name', ''),
    COALESCE((new.raw_user_meta_data ->> 'organization_id')::uuid, gen_random_uuid())
  );
  RETURN new;
END;
$$;

-- Créer le trigger s'il n'existe pas
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();