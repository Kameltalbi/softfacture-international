-- Donner les permissions nécessaires à la fonction get_user_organization_id
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO anon;