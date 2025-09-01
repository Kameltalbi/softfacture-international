-- Create the missing get_user_organization_id function
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT organization_id FROM public.profiles 
  WHERE user_id = auth.uid() 
  LIMIT 1;
$$;