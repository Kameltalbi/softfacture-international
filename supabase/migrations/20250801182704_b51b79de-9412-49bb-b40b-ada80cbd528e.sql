-- Fix all function search path vulnerabilities for security
-- This prevents privilege escalation attacks by setting secure search paths

-- Fix get_user_emails function
CREATE OR REPLACE FUNCTION public.get_user_emails(user_ids uuid[])
RETURNS TABLE(id uuid, email text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
  SELECT au.id, au.email::text
  FROM auth.users au
  WHERE au.id = ANY(user_ids);
$function$;

-- Fix get_user_organization_plan function
CREATE OR REPLACE FUNCTION public.get_user_organization_plan()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
  SELECT plan FROM public.organizations 
  WHERE id = public.get_user_organization_id() 
  LIMIT 1;
$function$;

-- Fix extend_subscription function
CREATE OR REPLACE FUNCTION public.extend_subscription(org_id uuid, months integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  UPDATE public.organizations
  SET subscription_end = COALESCE(subscription_end, CURRENT_DATE) + (months || ' months')::interval,
      updated_at = now()
  WHERE id = org_id;
END;
$function$;

-- Fix get_subscription_status function
CREATE OR REPLACE FUNCTION public.get_subscription_status(start_date date, end_date date)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  IF end_date IS NULL THEN
    RETURN 'unlimited';
  ELSIF end_date < CURRENT_DATE THEN
    RETURN 'expired';
  ELSIF end_date <= CURRENT_DATE + INTERVAL '7 days' THEN
    RETURN 'expiring_soon';
  ELSE
    RETURN 'active';
  END IF;
END;
$function$;

-- Fix generate_invoice_number_on_insert function
CREATE OR REPLACE FUNCTION public.generate_invoice_number_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  current_year INTEGER;
  next_number INTEGER;
  new_invoice_number TEXT;
BEGIN
  -- Si un numéro est déjà fourni, ne pas le modifier
  IF NEW.invoice_number IS NOT NULL AND NEW.invoice_number != '' THEN
    RETURN NEW;
  END IF;
  
  current_year := EXTRACT(year FROM COALESCE(NEW.date, CURRENT_DATE));
  
  -- Utiliser la fonction existante pour générer le numéro
  SELECT public.get_next_document_number(
    NEW.organization_id,
    'invoice',
    'yearly',
    'F',
    'yearly'
  ) INTO new_invoice_number;
  
  NEW.invoice_number := new_invoice_number;
  
  RETURN NEW;
END;
$function$;

-- Fix initialize_document_numberings function
CREATE OR REPLACE FUNCTION public.initialize_document_numberings(org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Vérifier si l'organisation a déjà des paramètres de numérotation
  IF NOT EXISTS (
    SELECT 1 FROM public.document_numberings 
    WHERE organization_id = org_id
  ) THEN
    -- Créer les paramètres par défaut pour tous les types de documents
    INSERT INTO public.document_numberings (
      organization_id,
      document_type,
      prefix,
      format,
      next_number,
      reset_frequency
    ) VALUES 
    (org_id, 'invoice', 'F', 'yearly', 1, 'yearly'),
    (org_id, 'quote', 'DEVIS-', 'yearly', 1, 'yearly'),
    (org_id, 'delivery_note', 'BL-', 'yearly', 1, 'yearly'),
    (org_id, 'credit_note', 'AV-', 'yearly', 1, 'yearly');
  END IF;
END;
$function$;

-- Fix initialize_organization_numberings function
CREATE OR REPLACE FUNCTION public.initialize_organization_numberings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Initialiser les paramètres de numérotation pour la nouvelle organisation
  PERFORM public.initialize_document_numberings(NEW.id);
  RETURN NEW;
END;
$function$;

-- Fix get_ca_par_categorie function
CREATE OR REPLACE FUNCTION public.get_ca_par_categorie()
RETURNS TABLE(category text, total_amount numeric)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
  SELECT 
    COALESCE(p.category, 'Non catégorisé') as category,
    SUM(ii.total_price) as total_amount
  FROM public.invoice_items ii
  JOIN public.invoices i ON ii.invoice_id = i.id
  LEFT JOIN public.products p ON ii.product_id = p.id
  WHERE i.organization_id = public.get_user_organization_id()
    AND ii.organization_id = public.get_user_organization_id()
  GROUP BY COALESCE(p.category, 'Non catégorisé')
  ORDER BY total_amount DESC;
$function$;

-- Fix get_recouvrement_data function
CREATE OR REPLACE FUNCTION public.get_recouvrement_data(sel_year integer, sel_month integer)
RETURNS TABLE(id uuid, invoice_number text, client_id uuid, client_name text, date date, amount_total numeric, amount_paid numeric, status text, days_late integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    i.id,
    i.invoice_number,
    i.client_id,
    c.name as client_name,
    i.date,
    i.total_amount as amount_total,
    COALESCE(i.amount_paid, 0) as amount_paid,
    CASE
      WHEN COALESCE(i.amount_paid, 0) >= i.total_amount THEN 'payée'
      WHEN COALESCE(i.amount_paid, 0) > 0 THEN 'partiellement payée'
      ELSE 'non payée'
    END as status,
    CASE
      WHEN COALESCE(i.amount_paid, 0) >= i.total_amount THEN NULL
      ELSE EXTRACT(day FROM CURRENT_DATE - i.date)::integer
    END as days_late
  FROM public.invoices i
  JOIN public.clients c ON c.id = i.client_id
  WHERE i.organization_id = public.get_user_organization_id()
    AND EXTRACT(year FROM i.date) = sel_year
    AND (sel_month IS NULL OR EXTRACT(month FROM i.date) = sel_month);
END;
$function$;