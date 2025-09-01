-- Migration pour le système d'emails automatiques SoftFacture
-- Date: 2025-01-08
-- Description: Tables pour la séquence d'onboarding email avec Resend

-- Table des utilisateurs (si pas déjà existante)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  first_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  first_invoice_at TIMESTAMP WITH TIME ZONE
);

-- Journal des envois e-mails avec idempotence
CREATE TABLE IF NOT EXISTS email_log (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template TEXT NOT NULL CHECK (template IN ('welcome', 'tutorial', 'demo')),
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  message_id TEXT,                   -- ID Resend pour tracking
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'bounced', 'opened', 'clicked', 'error')),
  meta JSONB DEFAULT '{}',
  UNIQUE (user_id, template)         -- Idempotence: un seul envoi par template/utilisateur
);

-- Webhook events Resend (trace brute des événements)
CREATE TABLE IF NOT EXISTS email_events_resend (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  event JSONB NOT NULL
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_email_log_user ON email_log(user_id);
CREATE INDEX IF NOT EXISTS idx_email_log_template ON email_log(template);
CREATE INDEX IF NOT EXISTS idx_email_log_status ON email_log(status);
CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at);
CREATE INDEX IF NOT EXISTS idx_users_first_invoice ON users(first_invoice_at);

-- Commentaires pour la documentation
COMMENT ON TABLE users IS 'Table des utilisateurs pour le système d''emails automatiques';
COMMENT ON TABLE email_log IS 'Journal des envois d''emails avec idempotence et tracking des statuts';
COMMENT ON TABLE email_events_resend IS 'Événements webhook bruts de Resend pour audit et debugging';
COMMENT ON COLUMN email_log.template IS 'Type d''email: welcome (J0), tutorial (J2), demo (J5)';
COMMENT ON COLUMN email_log.status IS 'Statut de l''email: sent, delivered, bounced, opened, clicked, error';
COMMENT ON COLUMN email_log.meta IS 'Métadonnées additionnelles (erreurs, retry, etc.)';

-- Fonction helper pour vérifier si un email a déjà été envoyé
CREATE OR REPLACE FUNCTION was_email_sent(p_user_id UUID, p_template TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 FROM email_log 
    WHERE user_id = p_user_id AND template = p_template
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- Fonction helper pour logger un envoi d'email
CREATE OR REPLACE FUNCTION log_email_sent(
  p_user_id UUID, 
  p_template TEXT, 
  p_message_id TEXT DEFAULT NULL,
  p_meta JSONB DEFAULT '{}'
)
RETURNS BIGINT AS $$
DECLARE
  v_id BIGINT;
BEGIN
  INSERT INTO email_log (user_id, template, message_id, meta)
  VALUES (p_user_id, p_template, p_message_id, p_meta)
  RETURNING id INTO v_id;
  
  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction helper pour mettre à jour le statut d'un email
CREATE OR REPLACE FUNCTION update_email_status(
  p_message_id TEXT,
  p_status TEXT,
  p_meta JSONB DEFAULT '{}'
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE email_log 
  SET status = p_status, meta = meta || p_meta
  WHERE message_id = p_message_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Vues utiles pour le monitoring
CREATE OR REPLACE VIEW email_stats AS
SELECT 
  template,
  status,
  COUNT(*) as count,
  DATE_TRUNC('day', sent_at) as date
FROM email_log 
GROUP BY template, status, DATE_TRUNC('day', sent_at)
ORDER BY date DESC, template, status;

-- RLS (Row Level Security) si nécessaire
-- ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE email_events_resend ENABLE ROW LEVEL SECURITY;

