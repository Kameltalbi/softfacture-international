-- Migration pour implémenter le blocage dur après 30 jours d'essai
-- Avec système d'alerte à partir du 23ème jour

-- Fonction pour vérifier si l'organisation est en période d'essai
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

-- Fonction pour obtenir le nombre de jours restants dans l'essai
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

-- Fonction pour vérifier si l'organisation doit afficher un avertissement (jour 23-30)
CREATE OR REPLACE FUNCTION should_show_trial_warning(org_id uuid)
RETURNS boolean AS $$
DECLARE
  days_remaining INTEGER;
BEGIN
  days_remaining := get_trial_days_remaining(org_id);
  
  -- Afficher l'avertissement si il reste 7 jours ou moins (jour 23-30)
  RETURN days_remaining <= 7 AND days_remaining > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si l'organisation est bloquée (après jour 30)
CREATE OR REPLACE FUNCTION is_trial_expired(org_id uuid)
RETURNS boolean AS $$
DECLARE
  days_remaining INTEGER;
BEGIN
  days_remaining := get_trial_days_remaining(org_id);
  
  -- Bloqué si 0 jours ou moins restants
  RETURN days_remaining <= 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour obtenir le message d'avertissement approprié
CREATE OR REPLACE FUNCTION get_trial_warning_message(org_id uuid)
RETURNS text AS $$
DECLARE
  days_remaining INTEGER;
BEGIN
  days_remaining := get_trial_days_remaining(org_id);
  
  IF days_remaining <= 0 THEN
    RETURN 'Votre essai gratuit a expiré. Mettez à niveau pour continuer à utiliser SoftFacture.';
  ELSIF days_remaining = 1 THEN
    RETURN 'Il vous reste 1 jour d''essai gratuit. Mettez à niveau pour ne pas perdre vos informations.';
  ELSE
    RETURN 'Il vous reste ' || days_remaining || ' jours d''essai gratuit. Mettez à niveau pour ne pas perdre vos informations.';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policy pour bloquer l'accès aux données si l'essai a expiré
CREATE POLICY "Block access if trial expired" ON public.invoices
  FOR ALL USING (
    NOT is_trial_expired(get_user_organization_id())
  );

CREATE POLICY "Block access if trial expired" ON public.quotes
  FOR ALL USING (
    NOT is_trial_expired(get_user_organization_id())
  );

CREATE POLICY "Block access if trial expired" ON public.clients
  FOR ALL USING (
    NOT is_trial_expired(get_user_organization_id())
  );

CREATE POLICY "Block access if trial expired" ON public.products
  FOR ALL USING (
    NOT is_trial_expired(get_user_organization_id())
  );

CREATE POLICY "Block access if trial expired" ON public.categories
  FOR ALL USING (
    NOT is_trial_expired(get_user_organization_id())
  );

-- Permettre la lecture des données existantes même après expiration (pour export)
CREATE POLICY "Allow read access for data export" ON public.invoices
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM public.profiles 
      WHERE organization_id = get_user_organization_id()
    )
  );

CREATE POLICY "Allow read access for data export" ON public.quotes
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM public.profiles 
      WHERE organization_id = get_user_organization_id()
    )
  );

CREATE POLICY "Allow read access for data export" ON public.clients
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM public.profiles 
      WHERE organization_id = get_user_organization_id()
    )
  );

CREATE POLICY "Allow read access for data export" ON public.products
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM public.profiles 
      WHERE organization_id = get_user_organization_id()
    )
  );

CREATE POLICY "Allow read access for data export" ON public.categories
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM public.profiles 
      WHERE organization_id = get_user_organization_id()
    )
  ); 