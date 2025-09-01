-- Créer la fonction get_user_organization_id manquante
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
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
    RAISE EXCEPTION 'User organization not found';
  END IF;
  
  RETURN org_id;
END;
$function$;