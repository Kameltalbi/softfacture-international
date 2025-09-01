-- Sécurisation de la table organizations
-- S'assurer que RLS est activé et que les accès sont strictement contrôlés

-- 1. Vérifier que RLS est activé sur la table organizations
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer toute politique potentiellement trop permissive
DROP POLICY IF EXISTS "Public read access" ON public.organizations;
DROP POLICY IF EXISTS "Anonymous access" ON public.organizations;
DROP POLICY IF EXISTS "Public access" ON public.organizations;

-- 3. S'assurer que seules les bonnes politiques existent
-- Recréer les politiques avec des restrictions strictes

-- Politique pour que les utilisateurs ne voient que leur propre organisation
DROP POLICY IF EXISTS "Users can view their organization" ON public.organizations;
CREATE POLICY "Users can view their organization" 
ON public.organizations 
FOR SELECT 
TO authenticated
USING (id = get_user_organization_id());

-- Politique pour que les admins puissent modifier leur organisation
DROP POLICY IF EXISTS "Admins can update their organization" ON public.organizations;
CREATE POLICY "Admins can update their organization" 
ON public.organizations 
FOR UPDATE 
TO authenticated
USING (
  id = get_user_organization_id() 
  AND EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND organization_id = get_user_organization_id() 
    AND role = 'admin'
  )
);

-- Politique pour que seuls les superadmins voient toutes les organisations
DROP POLICY IF EXISTS "Superadmins can view all organizations" ON public.organizations;
CREATE POLICY "Superadmins can view all organizations" 
ON public.organizations 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- Politique pour que seuls les superadmins puissent créer des organisations
DROP POLICY IF EXISTS "Superadmins can create organizations" ON public.organizations;
CREATE POLICY "Superadmins can create organizations" 
ON public.organizations 
FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- Politique pour que seuls les superadmins puissent supprimer des organisations
DROP POLICY IF EXISTS "Superadmins can delete organizations" ON public.organizations;
CREATE POLICY "Superadmins can delete organizations" 
ON public.organizations 
FOR DELETE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- Politique pour que seuls les superadmins puissent modifier toutes les organisations
DROP POLICY IF EXISTS "Superadmins can update all organizations" ON public.organizations;
CREATE POLICY "Superadmins can update all organizations" 
ON public.organizations 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- 4. S'assurer qu'aucun accès anonyme n'est possible
-- Révoquer tous les privilèges publics sur la table
REVOKE ALL ON public.organizations FROM anon;
REVOKE ALL ON public.organizations FROM public;

-- 5. Accorder seulement les privilèges nécessaires aux utilisateurs authentifiés
GRANT SELECT, UPDATE ON public.organizations TO authenticated;

-- 6. Log de sécurité - créer un enregistrement de cette correction
INSERT INTO public.organization_history (
  organization_id,
  action,
  details,
  performed_by
) 
SELECT 
  id,
  'security_fix_organizations_rls',
  jsonb_build_object(
    'issue', 'Secured organizations table with strict RLS policies',
    'fixed_at', now(),
    'policies_updated', array[
      'Users can view their organization',
      'Admins can update their organization', 
      'Superadmins can view all organizations',
      'Superadmins can create organizations',
      'Superadmins can delete organizations',
      'Superadmins can update all organizations'
    ]
  ),
  null
FROM public.organizations
LIMIT 1;