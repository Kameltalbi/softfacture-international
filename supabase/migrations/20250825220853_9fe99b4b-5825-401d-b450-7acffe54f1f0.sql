-- Créer une fonction pour que les superadmins puissent compter les documents de toutes les organisations
CREATE OR REPLACE FUNCTION public.get_organization_documents_count(org_id uuid)
RETURNS TABLE(
  invoices_count bigint,
  quotes_count bigint,
  delivery_notes_count bigint,
  credit_notes_count bigint,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Vérifier que l'utilisateur est superadmin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Superadmin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    (SELECT COUNT(*) FROM public.invoices WHERE organization_id = org_id) as invoices_count,
    (SELECT COUNT(*) FROM public.quotes WHERE organization_id = org_id) as quotes_count,
    (SELECT COUNT(*) FROM public.delivery_notes WHERE organization_id = org_id) as delivery_notes_count,
    (SELECT COUNT(*) FROM public.credit_notes WHERE organization_id = org_id) as credit_notes_count,
    (
      (SELECT COUNT(*) FROM public.invoices WHERE organization_id = org_id) +
      (SELECT COUNT(*) FROM public.quotes WHERE organization_id = org_id) +
      (SELECT COUNT(*) FROM public.delivery_notes WHERE organization_id = org_id) +
      (SELECT COUNT(*) FROM public.credit_notes WHERE organization_id = org_id)
    ) as total_count;
END;
$$;