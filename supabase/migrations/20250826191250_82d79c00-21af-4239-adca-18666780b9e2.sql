-- Supprimer et recréer la fonction get_user_organization_id pour forcer le cache
DROP FUNCTION IF EXISTS public.get_user_organization_id();

-- Recréer la fonction get_user_organization_id
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  org_id UUID;
BEGIN
  -- Récupérer l'organization_id depuis le profil de l'utilisateur connecté
  SELECT organization_id INTO org_id
  FROM public.profiles 
  WHERE user_id = auth.uid();
  
  -- Retourner l'organization_id ou lever une exception si non trouvé
  IF org_id IS NULL THEN
    RAISE EXCEPTION 'User organization not found for user %', auth.uid();
  END IF;
  
  RETURN org_id;
END;
$function$;

-- Donner les permissions nécessaires
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO service_role;