-- Créer ou recréer la fonction get_user_organization_id
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  org_id uuid;
BEGIN
  -- Récupérer l'organization_id depuis la table profiles
  SELECT organization_id INTO org_id
  FROM public.profiles
  WHERE user_id = auth.uid()
  LIMIT 1;
  
  -- Retourner l'ID de l'organisation ou NULL si non trouvé
  RETURN org_id;
END;
$$;