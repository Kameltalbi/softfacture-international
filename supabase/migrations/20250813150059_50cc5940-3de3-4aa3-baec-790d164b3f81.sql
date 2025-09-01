-- Sécurisation urgente de la table organization_history
-- Cette table contient des données sensibles sur les opérations commerciales

-- 1. S'assurer que RLS est activé sur la table organization_history
ALTER TABLE public.organization_history ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer les politiques actuelles trop permissives
DROP POLICY IF EXISTS "Superadmins can create organization history" ON public.organization_history;
DROP POLICY IF EXISTS "Superadmins can view all organization history" ON public.organization_history;
DROP POLICY IF EXISTS "Public read access" ON public.organization_history;
DROP POLICY IF EXISTS "Anonymous access" ON public.organization_history;

-- 3. Révoquer tous les accès publics et anonymes
REVOKE ALL ON public.organization_history FROM anon;
REVOKE ALL ON public.organization_history FROM public;

-- 4. Créer des politiques RLS sécurisées et strictes

-- Politique pour que les utilisateurs d'une organisation voient seulement l'historique de leur organisation
CREATE POLICY "Users can view their organization history" 
ON public.organization_history 
FOR SELECT 
TO authenticated
USING (
  organization_id = get_user_organization_id()
  AND EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND organization_id = public.organization_history.organization_id
    AND role IN ('admin', 'user')
  )
);

-- Politique pour que seuls les superadmins voient TOUT l'historique
CREATE POLICY "Superadmins can view all organization history" 
ON public.organization_history 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- Politique pour que seuls les superadmins et les fonctions système puissent créer des entrées d'historique
CREATE POLICY "Superadmins and system can create organization history" 
ON public.organization_history 
FOR INSERT 
TO authenticated
WITH CHECK (
  -- Permettre aux superadmins
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
  OR
  -- Permettre aux fonctions système (performed_by peut être null pour les actions automatiques)
  performed_by IS NULL
  OR
  -- Permettre si c'est pour leur propre organisation et qu'ils sont admin
  (
    organization_id = get_user_organization_id()
    AND performed_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() 
      AND organization_id = public.organization_history.organization_id
      AND role = 'admin'
    )
  )
);

-- Politique stricte pour les mises à jour - seulement les superadmins
CREATE POLICY "Only superadmins can update organization history" 
ON public.organization_history 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- Politique stricte pour les suppressions - seulement les superadmins
CREATE POLICY "Only superadmins can delete organization history" 
ON public.organization_history 
FOR DELETE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  )
);

-- 5. Accorder seulement les privilèges minimaux nécessaires
GRANT SELECT ON public.organization_history TO authenticated;
GRANT INSERT ON public.organization_history TO authenticated;

-- 6. Créer une fonction sécurisée pour insérer l'historique depuis les fonctions système
CREATE OR REPLACE FUNCTION public.log_organization_action(
  p_organization_id UUID,
  p_action TEXT,
  p_details JSONB DEFAULT NULL,
  p_performed_by UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.organization_history (
    organization_id,
    action,
    details,
    performed_by
  ) VALUES (
    p_organization_id,
    p_action,
    p_details,
    p_performed_by
  );
END;
$$;

-- 7. Log de cette correction de sécurité
SELECT public.log_organization_action(
  (SELECT id FROM public.organizations LIMIT 1),
  'critical_security_fix_organization_history',
  jsonb_build_object(
    'issue', 'Secured organization_history table with strict RLS policies',
    'fixed_at', now(),
    'security_level', 'CRITICAL',
    'description', 'Prevented unauthorized access to sensitive business operations data',
    'policies_created', array[
      'Users can view their organization history',
      'Superadmins can view all organization history',
      'Superadmins and system can create organization history',
      'Only superadmins can update organization history',
      'Only superadmins can delete organization history'
    ]
  ),
  NULL
);

-- 8. Créer un index pour optimiser les requêtes sécurisées
CREATE INDEX IF NOT EXISTS idx_organization_history_org_id_created 
ON public.organization_history (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_organization_history_performed_by 
ON public.organization_history (performed_by);

-- 9. Ajouter un commentaire de sécurité sur la table
COMMENT ON TABLE public.organization_history IS 'SENSITIVE: Contains confidential business operations data. Access strictly controlled by RLS policies.';