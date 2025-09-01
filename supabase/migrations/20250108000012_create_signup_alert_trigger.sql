-- Migration pour créer le système d'alerte d'inscription
-- Date: 2025-01-08

-- Fonction pour déclencher l'alerte d'inscription
CREATE OR REPLACE FUNCTION trigger_signup_alert()
RETURNS TRIGGER AS $$
DECLARE
  user_data JSONB;
  organization_data JSONB;
BEGIN
  -- Récupérer les données de l'utilisateur
  SELECT 
    jsonb_build_object(
      'id', au.id,
      'email', au.email,
      'user_metadata', au.raw_user_meta_data,
      'created_at', au.created_at
    ) INTO user_data
  FROM auth.users au
  WHERE au.id = NEW.owner_id;
  
  -- Préparer les données de l'organisation
  organization_data := jsonb_build_object(
    'id', NEW.id,
    'name', NEW.name,
    'email', NEW.email,
    'phone', NEW.phone,
    'plan', NEW.plan,
    'created_at', NEW.created_at
  );
  
  -- Appeler l'Edge Function pour envoyer les alertes
  PERFORM
    net.http_post(
      url := 'https://ouuzkeyotnujojkavjcj.supabase.co/functions/v1/send-signup-alert',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('request.header.apikey')
      ),
      body := jsonb_build_object(
        'organization', organization_data,
        'user', user_data
      )
    );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log l'erreur mais ne bloque pas l'insertion
    RAISE WARNING 'Erreur lors de l\'envoi de l\'alerte d\'inscription: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour déclencher l'alerte à chaque nouvelle organisation
DROP TRIGGER IF EXISTS signup_alert_trigger ON organizations;
CREATE TRIGGER signup_alert_trigger
  AFTER INSERT ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION trigger_signup_alert();

-- Fonction de test pour vérifier le système
CREATE OR REPLACE FUNCTION test_signup_alert()
RETURNS TEXT AS $$
DECLARE
  test_org JSONB;
  test_user JSONB;
  result TEXT;
BEGIN
  -- Données de test
  test_org := jsonb_build_object(
    'id', 'test-org-123',
    'name', 'Organisation Test',
    'email', 'test@example.com',
    'phone', '12345678',
    'plan', 'Essai gratuit',
    'created_at', NOW()
  );
  
  test_user := jsonb_build_object(
    'id', 'test-user-123',
    'email', 'user@example.com',
    'user_metadata', jsonb_build_object('full_name', 'Utilisateur Test'),
    'created_at', NOW()
  );
  
  -- Test de l'Edge Function
  SELECT 
    content::text INTO result
  FROM 
    net.http_post(
      url := 'https://ouuzkeyotnujojkavjcj.supabase.co/functions/v1/send-signup-alert',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('request.header.apikey')
      ),
      body := jsonb_build_object(
        'organization', test_org,
        'user', test_user
      )
    );
  
  RETURN 'Test d\'alerte d\'inscription réussi: ' || result;
EXCEPTION
  WHEN OTHERS THEN
    RETURN 'Erreur lors du test: ' || SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Commentaires pour la documentation
COMMENT ON FUNCTION trigger_signup_alert() IS 'Déclenche l''envoi d''alertes email lors de nouvelles inscriptions';
COMMENT ON FUNCTION test_signup_alert() IS 'Fonction de test pour vérifier le système d''alerte d''inscription';
COMMENT ON TRIGGER signup_alert_trigger ON organizations IS 'Trigger automatique pour les alertes d''inscription';

