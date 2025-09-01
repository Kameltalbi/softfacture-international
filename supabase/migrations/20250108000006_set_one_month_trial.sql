-- Migration pour définir une période d'essai de 1 mois pour les nouvelles organisations

-- Fonction pour créer une organisation avec une période d'essai de 1 mois
CREATE OR REPLACE FUNCTION create_organization_with_trial()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  org_id UUID;
BEGIN
  -- Créer une nouvelle organisation avec période d'essai de 1 mois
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
    'active',  -- Statut actif pour la période d'essai
    COALESCE(NEW.raw_user_meta_data->>'plan', 'essential'),  -- Plan par défaut
    CURRENT_DATE,  -- Début de l'abonnement aujourd'hui
    CURRENT_DATE + INTERVAL '1 month'  -- Fin de l'essai dans 1 mois
  )
  RETURNING id INTO org_id;

  -- Créer le profil utilisateur
  INSERT INTO public.profiles (user_id, organization_id, first_name, last_name, role)
  VALUES (
    NEW.id,
    org_id,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    'admin' -- Le premier utilisateur devient admin de son organisation
  );

  RETURN NEW;
END;
$$;

-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recréer le trigger avec la nouvelle fonction
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_organization_with_trial();

-- Fonction pour prolonger l'abonnement après la période d'essai
CREATE OR REPLACE FUNCTION extend_subscription_after_trial(org_id uuid, months integer)
RETURNS void AS $$
BEGIN
  UPDATE public.organizations
  SET subscription_end = COALESCE(subscription_end, CURRENT_DATE) + (months || ' months')::interval,
      updated_at = now()
  WHERE id = org_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour vérifier si une organisation est en période d'essai
CREATE OR REPLACE FUNCTION is_in_trial_period(org_id uuid)
RETURNS boolean AS $$
DECLARE
  end_date DATE;
BEGIN
  SELECT subscription_end INTO end_date
  FROM public.organizations
  WHERE id = org_id;
  
  RETURN end_date IS NOT NULL AND end_date > CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour obtenir le nombre de jours restants dans la période d'essai
CREATE OR REPLACE FUNCTION get_trial_days_remaining(org_id uuid)
RETURNS integer AS $$
DECLARE
  end_date DATE;
BEGIN
  SELECT subscription_end INTO end_date
  FROM public.organizations
  WHERE id = org_id;
  
  IF end_date IS NULL THEN
    RETURN 0;
  END IF;
  
  RETURN GREATEST(0, end_date - CURRENT_DATE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 