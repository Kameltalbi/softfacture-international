-- Continue fixing remaining functions with unsafe search paths

-- Fix get_stock_actuel function
CREATE OR REPLACE FUNCTION public.get_stock_actuel()
RETURNS TABLE(id uuid, name text, sku text, category text, stock_quantity integer, price numeric, active boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
  SELECT 
    p.id,
    p.name,
    p.sku,
    p.category,
    p.stock_quantity,
    p.price,
    p.active
  FROM public.products p
  WHERE p.organization_id = public.get_user_organization_id()
    AND p.track_stock = true
  ORDER BY p.name;
$function$;

-- Fix protect_validated_invoice_fields function
CREATE OR REPLACE FUNCTION public.protect_validated_invoice_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
BEGIN
  -- Si la facture est validée ou payée, protéger certains champs
  IF OLD.statut IN ('validee', 'payee') THEN
    -- Empêcher la modification du numéro de facture
    IF NEW.invoice_number != OLD.invoice_number THEN
      RAISE EXCEPTION 'Le numéro de facture ne peut pas être modifié après validation';
    END IF;
    
    -- Empêcher la modification de la date pour les factures payées
    IF OLD.statut = 'payee' AND NEW.date != OLD.date THEN
      RAISE EXCEPTION 'La date ne peut pas être modifiée pour une facture payée';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Fix can_access_feature function
CREATE OR REPLACE FUNCTION public.can_access_feature(feature_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  user_plan TEXT;
BEGIN
  user_plan := public.get_user_organization_plan();

  IF user_plan = 'pro' THEN
    RETURN TRUE;
  ELSIF user_plan = 'essential' THEN
    -- Fonctionnalités disponibles pour le plan Essential (incluant taxes personnalisées et gestion des devises)
    RETURN feature_name IN (
      'invoices', 'quotes', 'clients', 'products', 'credit_notes', 
      'categories', 'pdf_export', 'automatic_statuses', 'basic_reports',
      'client_management', 'standard_taxes', 'custom_taxes', 'discounts', 
      'standard_pdf_templates', 'customizable_footer', 'dashboard_stats', 
      'limited_storage', 'responsive_interface', 'currencies'
    );
  END IF;

  RETURN FALSE;
END;
$function$;

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  org_id UUID;
  existing_org_id TEXT;
BEGIN
  -- Récupérer l'organization_id depuis les métadonnées
  existing_org_id := NEW.raw_user_meta_data->>'organization_id';
  
  -- Debug logging
  RAISE LOG 'handle_new_user: user_id=%, email=%, existing_org_id=%, metadata=%', 
    NEW.id, NEW.email, existing_org_id, NEW.raw_user_meta_data::text;
  
  -- Si un organization_id est fourni, l'utilisateur est ajouté par un admin
  IF existing_org_id IS NOT NULL AND existing_org_id != '' THEN
    BEGIN
      -- Convertir en UUID et vérifier que l'organisation existe
      org_id := existing_org_id::UUID;
      
      -- Vérifier que l'organisation existe
      IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = org_id) THEN
        RAISE EXCEPTION 'Organisation non trouvée: %', org_id;
      END IF;
      
      RAISE LOG 'Ajout d''utilisateur à l''organisation existante: %', org_id;
    EXCEPTION WHEN OTHERS THEN
      RAISE LOG 'Erreur lors de la conversion organization_id: %, erreur: %', existing_org_id, SQLERRM;
      RAISE EXCEPTION 'ID d''organisation invalide: %', existing_org_id;
    END;
  ELSE
    -- Nouvel utilisateur qui s'inscrit - créer une nouvelle organisation
    RAISE LOG 'Création d''une nouvelle organisation pour l''utilisateur: %', NEW.id;
    
    INSERT INTO public.organizations (
      name, 
      address, 
      email, 
      phone, 
      website, 
      vat_number,
      status,
      plan,
      subscription_start,
      subscription_end
    )
    VALUES (
      COALESCE(NEW.raw_user_meta_data->>'organization_name', 'Mon Organisation'),
      NEW.raw_user_meta_data->>'organization_address',
      NEW.raw_user_meta_data->>'organization_email',
      NEW.raw_user_meta_data->>'organization_phone',
      NEW.raw_user_meta_data->>'organization_website',
      NEW.raw_user_meta_data->>'organization_vat_number',
      'pending', -- Statut par défaut pour validation par superadmin
      COALESCE(NEW.raw_user_meta_data->>'plan', 'essential'),
      NULL,
      NULL
    )
    RETURNING id INTO org_id;
    
    RAISE LOG 'Nouvelle organisation créée: %', org_id;
  END IF;

  -- Créer le profil utilisateur
  INSERT INTO public.profiles (
    user_id, 
    organization_id, 
    first_name, 
    last_name, 
    email,
    role
  )
  VALUES (
    NEW.id,
    org_id,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    NEW.email,
    CASE 
      WHEN existing_org_id IS NOT NULL AND existing_org_id != '' THEN 
        COALESCE(NEW.raw_user_meta_data->>'role', 'user')
      ELSE 'admin' 
    END
  );
  
  RAISE LOG 'Profil créé pour l''utilisateur: % dans l''organisation: %', NEW.id, org_id;

  RETURN NEW;
END;
$function$;

-- Fix check_plan_limits function
CREATE OR REPLACE FUNCTION public.check_plan_limits(limit_type text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  user_plan TEXT;
BEGIN
  user_plan := public.get_user_organization_plan();

  CASE limit_type
    WHEN 'max_users' THEN
      RETURN CASE user_plan 
        WHEN 'essential' THEN 2  -- 2 utilisateurs pour le plan essential (correction)
        WHEN 'pro' THEN 3        -- 3 utilisateurs pour le plan pro
        ELSE 2                   -- Valeur par défaut 2 utilisateurs
      END;
    WHEN 'additional_user_cost' THEN
      -- Coût par utilisateur supplémentaire (20 DT HT/an)
      RETURN 20;
    ELSE
      RETURN 0;
  END CASE;
END;
$function$;

-- Fix get_next_document_number function
CREATE OR REPLACE FUNCTION public.get_next_document_number(p_organization_id uuid, p_document_type text, p_reset_frequency text, p_prefix text, p_format text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''  -- Secure search path
AS $function$
DECLARE
  v_year INTEGER := EXTRACT(year FROM now());
  v_month INTEGER := EXTRACT(month FROM now());
  v_current_number INTEGER;
  v_next_number INTEGER;
  v_formatted_number TEXT;
  v_month_for_sequence INTEGER := NULL;
  v_initial_number INTEGER;
BEGIN
  -- Déterminer si on a besoin du mois dans la séquence
  IF p_reset_frequency = 'monthly' THEN
    v_month_for_sequence := v_month;
  END IF;
  
  -- Récupérer le numéro de départ depuis document_numberings
  SELECT next_number INTO v_initial_number
  FROM public.document_numberings
  WHERE organization_id = p_organization_id 
    AND document_type = p_document_type;
  
  -- Si pas trouvé, utiliser 1 par défaut
  IF v_initial_number IS NULL THEN
    v_initial_number := 1;
  END IF;
  
  -- Insérer ou mettre à jour la séquence de façon atomique
  INSERT INTO public.numbering_sequences (
    organization_id, 
    document_type, 
    year, 
    month, 
    current_number
  )
  VALUES (
    p_organization_id,
    p_document_type,
    v_year,
    v_month_for_sequence,
    v_initial_number
  )
  ON CONFLICT (organization_id, document_type, year, month)
  DO UPDATE SET 
    current_number = public.numbering_sequences.current_number + 1,
    updated_at = now()
  RETURNING current_number INTO v_current_number;
  
  -- Générer le numéro formaté selon le format choisi
  CASE p_format
    WHEN 'yearly' THEN
      v_formatted_number := p_prefix || v_year || '-' || LPAD(v_current_number::TEXT, 4, '0');
    WHEN 'monthly' THEN
      v_formatted_number := p_prefix || v_year || LPAD(v_month::TEXT, 2, '0') || '-' || LPAD(v_current_number::TEXT, 3, '0');
    WHEN 'incremental' THEN
      v_formatted_number := p_prefix || LPAD(v_current_number::TEXT, 4, '0');
    ELSE
      -- Format par défaut
      v_formatted_number := p_prefix || v_year || '-' || LPAD(v_current_number::TEXT, 4, '0');
  END CASE;
  
  RETURN v_formatted_number;
END;
$function$;