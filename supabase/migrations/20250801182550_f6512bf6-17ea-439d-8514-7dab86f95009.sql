-- Create the critical missing get_user_organization_id function
-- This function is used by ALL RLS policies for multitenant data isolation
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = ''  -- Secure search path to prevent privilege escalation
AS $$
  SELECT p.organization_id 
  FROM public.profiles p 
  WHERE p.user_id = auth.uid() 
  LIMIT 1;
$$;

-- Add comment for documentation
COMMENT ON FUNCTION public.get_user_organization_id() IS 
'Returns the organization_id for the currently authenticated user. Critical for RLS policies.';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_organization_id() TO authenticated;