-- Final batch of critical function security fixes

-- Fix is_superadmin function
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  );
$function$;

-- Fix before_insert_profile function  
CREATE OR REPLACE FUNCTION public.before_insert_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  max_allowed INT;
  current_count INT;
  org_plan TEXT;
BEGIN
  -- Récupérer le plan de l'organisation
  SELECT plan INTO org_plan FROM public.organizations WHERE id = NEW.organization_id;
  
  -- Définir la limite basée sur le plan en utilisant la fonction check_plan_limits
  max_allowed := public.check_plan_limits('max_users');
  
  -- Compter les utilisateurs actuels
  SELECT COUNT(*) INTO current_count FROM public.profiles
  WHERE organization_id = NEW.organization_id;

  -- Vérifier la limite
  IF current_count >= max_allowed THEN
    RAISE EXCEPTION 'Limite d''utilisateurs atteinte pour le plan % (% utilisateurs max). Passez au plan Pro ou ajoutez des utilisateurs supplémentaires.', 
      COALESCE(org_plan, 'essential'), max_allowed;
  END IF;

  RETURN NEW;
END;
$function$;

-- Fix mark_invoice_as_paid function
CREATE OR REPLACE FUNCTION public.mark_invoice_as_paid(invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Vérifier que la facture existe et est validée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'validee'
    AND organization_id = public.get_user_organization_id()
  ) THEN
    RAISE EXCEPTION 'Facture introuvable ou non validée';
  END IF;
  
  -- Passer la facture au statut payée
  UPDATE public.invoices 
  SET statut = 'payee',
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = public.get_user_organization_id();
END;
$function$;

-- Fix update_exchange_rates_updated_at function
CREATE OR REPLACE FUNCTION public.update_exchange_rates_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix generate_document_number function
CREATE OR REPLACE FUNCTION public.generate_document_number(org_id uuid, doc_type text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
    seq RECORD;
    new_number text;
    today date := CURRENT_DATE;
    formatted_number text;
BEGIN
    -- Verrouillage de la ligne concernée pour éviter les doublons
    SELECT * INTO seq
    FROM public.document_sequences
    WHERE organization_id = org_id AND document_type = doc_type
    FOR UPDATE;
    
    -- Si aucune séquence n'existe, la créer avec des valeurs par défaut
    IF NOT FOUND THEN
        INSERT INTO public.document_sequences (
            organization_id, 
            document_type, 
            prefix, 
            suffix, 
            next_number,
            reset_period
        ) VALUES (
            org_id, 
            doc_type, 
            CASE 
                WHEN doc_type = 'invoice' THEN 'F' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'quote' THEN 'DEVIS-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'delivery_note' THEN 'BL-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'credit_note' THEN 'AV-' || EXTRACT(year FROM today) || '-'
                ELSE doc_type || '-' || EXTRACT(year FROM today) || '-'
            END,
            '',
            1,
            'yearly'
        );
        
        -- Récupérer la nouvelle séquence
        SELECT * INTO seq
        FROM public.document_sequences
        WHERE organization_id = org_id AND document_type = doc_type
        FOR UPDATE;
    END IF;

    -- Reset périodique si nécessaire
    IF seq.reset_period = 'yearly' AND date_part('year', seq.last_reset_date) <> date_part('year', today) THEN
        UPDATE public.document_sequences
        SET next_number = 1, 
            last_reset_date = today,
            prefix = CASE 
                WHEN doc_type = 'invoice' THEN 'F' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'quote' THEN 'DEVIS-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'delivery_note' THEN 'BL-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'credit_note' THEN 'AV-' || EXTRACT(year FROM today) || '-'
                ELSE doc_type || '-' || EXTRACT(year FROM today) || '-'
            END,
            updated_at = now()
        WHERE organization_id = org_id AND document_type = doc_type;
        seq.next_number := 1;
    ELSIF seq.reset_period = 'monthly' AND 
          (date_part('year', seq.last_reset_date) <> date_part('year', today) OR
           date_part('month', seq.last_reset_date) <> date_part('month', today)) THEN
        UPDATE public.document_sequences
        SET next_number = 1, 
            last_reset_date = today,
            updated_at = now()
        WHERE organization_id = org_id AND document_type = doc_type;
        seq.next_number := 1;
    END IF;

    -- Génération du numéro formaté
    formatted_number := COALESCE(seq.prefix, '') || 
                       lpad(seq.next_number::text, 4, '0') || 
                       COALESCE(seq.suffix, '');

    -- Incrément du compteur
    UPDATE public.document_sequences
    SET next_number = seq.next_number + 1,
        updated_at = now()
    WHERE organization_id = org_id AND document_type = doc_type;

    RETURN formatted_number;
END;
$function$;