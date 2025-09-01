-- Créer la fonction get_user_organization_id qui est manquante
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT organization_id FROM public.profiles 
  WHERE user_id = auth.uid() 
  LIMIT 1;
$function$;