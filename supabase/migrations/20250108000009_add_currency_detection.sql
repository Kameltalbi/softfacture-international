-- Migration: Ajout de la détection automatique de devise
-- Date: 2025-01-08

-- Ajouter une colonne pour activer/désactiver la détection automatique
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS auto_currency_detection BOOLEAN DEFAULT true;

-- Ajouter une colonne pour la devise détectée automatiquement
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS detected_currency_code VARCHAR(3);

-- Ajouter une colonne pour la confiance de la détection
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS currency_detection_confidence VARCHAR(10) CHECK (currency_detection_confidence IN ('high', 'medium', 'low'));

-- Ajouter une colonne pour le pays détecté
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS detected_country_code VARCHAR(2);

-- Ajouter une colonne pour la date de dernière détection
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS currency_detection_date TIMESTAMP WITH TIME ZONE;

-- Fonction pour mettre à jour la devise détectée
CREATE OR REPLACE FUNCTION update_detected_currency(
  org_id UUID,
  currency_code VARCHAR(3),
  country_code VARCHAR(2),
  confidence VARCHAR(10)
) RETURNS VOID AS $$
BEGIN
  UPDATE organizations 
  SET 
    detected_currency_code = currency_code,
    detected_country_code = country_code,
    currency_detection_confidence = confidence,
    currency_detection_date = NOW()
  WHERE id = org_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour obtenir les statistiques de détection de devise
CREATE OR REPLACE FUNCTION get_currency_detection_stats()
RETURNS TABLE (
  total_organizations BIGINT,
  auto_detection_enabled BIGINT,
  most_detected_currency VARCHAR(3),
  most_detected_country VARCHAR(2),
  avg_confidence NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_organizations,
    COUNT(*) FILTER (WHERE auto_currency_detection = true) as auto_detection_enabled,
    (SELECT detected_currency_code 
     FROM organizations 
     WHERE detected_currency_code IS NOT NULL 
     GROUP BY detected_currency_code 
     ORDER BY COUNT(*) DESC 
     LIMIT 1) as most_detected_currency,
    (SELECT detected_country_code 
     FROM organizations 
     WHERE detected_country_code IS NOT NULL 
     GROUP BY detected_country_code 
     ORDER BY COUNT(*) DESC 
     LIMIT 1) as most_detected_country,
    (SELECT AVG(
      CASE 
        WHEN currency_detection_confidence = 'high' THEN 3
        WHEN currency_detection_confidence = 'medium' THEN 2
        WHEN currency_detection_confidence = 'low' THEN 1
        ELSE 0
      END
    ) FROM organizations WHERE currency_detection_confidence IS NOT NULL) as avg_confidence;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour suggérer une devise basée sur la détection
CREATE OR REPLACE FUNCTION suggest_currency_for_organization(org_id UUID)
RETURNS TABLE (
  suggested_currency VARCHAR(3),
  confidence VARCHAR(10),
  country VARCHAR(2),
  reason TEXT
) AS $$
DECLARE
  org_record RECORD;
BEGIN
  -- Récupérer les informations de l'organisation
  SELECT * INTO org_record FROM organizations WHERE id = org_id;
  
  -- Si la détection automatique est activée et qu'on a une devise détectée
  IF org_record.auto_currency_detection = true AND org_record.detected_currency_code IS NOT NULL THEN
    RETURN QUERY
    SELECT 
      org_record.detected_currency_code as suggested_currency,
      org_record.currency_detection_confidence as confidence,
      org_record.detected_country_code as country,
      'Détection automatique par IP/navigateur' as reason;
  ELSE
    -- Fallback sur EUR
    RETURN QUERY
    SELECT 
      'EUR' as suggested_currency,
      'low' as confidence,
      NULL as country,
      'Devise par défaut (aucune détection disponible)' as reason;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Index pour optimiser les requêtes de détection
CREATE INDEX IF NOT EXISTS idx_organizations_auto_currency_detection 
ON organizations(auto_currency_detection) 
WHERE auto_currency_detection = true;

CREATE INDEX IF NOT EXISTS idx_organizations_detected_currency 
ON organizations(detected_currency_code) 
WHERE detected_currency_code IS NOT NULL;

-- Commentaires pour la documentation
COMMENT ON COLUMN organizations.auto_currency_detection IS 'Active ou désactive la détection automatique de devise';
COMMENT ON COLUMN organizations.detected_currency_code IS 'Code de la devise détectée automatiquement (ex: EUR, USD)';
COMMENT ON COLUMN organizations.currency_detection_confidence IS 'Niveau de confiance de la détection (high, medium, low)';
COMMENT ON COLUMN organizations.detected_country_code IS 'Code pays détecté (ex: FR, US)';
COMMENT ON COLUMN organizations.currency_detection_date IS 'Date de la dernière détection de devise';

COMMENT ON FUNCTION update_detected_currency IS 'Met à jour les informations de devise détectée pour une organisation';
COMMENT ON FUNCTION get_currency_detection_stats IS 'Retourne les statistiques de détection de devise';
COMMENT ON FUNCTION suggest_currency_for_organization IS 'Suggère une devise pour une organisation basée sur la détection'; 