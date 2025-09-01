-- Migration pour restaurer les dates des factures basées sur leur numéro et date de création

-- Fonction pour extraire l'année du numéro de facture
CREATE OR REPLACE FUNCTION extract_year_from_invoice_number(invoice_number TEXT)
RETURNS INTEGER AS $$
BEGIN
  -- Extraire l'année du format F2024-0001 ou similaire
  IF invoice_number ~ '^F[0-9]{4}-[0-9]+$' THEN
    RETURN CAST(SUBSTRING(invoice_number FROM '^F([0-9]{4})') AS INTEGER);
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Restaurer les dates des factures validées qui ont perdu leur date
UPDATE public.invoices 
SET date = CASE 
  -- Si on peut extraire l'année du numéro de facture, utiliser le 1er janvier de cette année
  WHEN invoice_number IS NOT NULL AND extract_year_from_invoice_number(invoice_number) IS NOT NULL THEN
    DATE(extract_year_from_invoice_number(invoice_number) || '-01-01')
  -- Sinon, utiliser la date de création comme fallback
  WHEN created_at IS NOT NULL THEN
    DATE(created_at)
  -- Dernier recours: date actuelle
  ELSE CURRENT_DATE
END
WHERE statut = 'validee' 
  AND date IS NULL 
  AND invoice_number IS NOT NULL;

-- Optionnel: Si vous voulez une date plus précise basée sur created_at pour l'année du numéro
UPDATE public.invoices 
SET date = CASE 
  -- Si l'année du numéro correspond à l'année de creation, utiliser created_at
  WHEN invoice_number IS NOT NULL 
    AND extract_year_from_invoice_number(invoice_number) = EXTRACT(year FROM created_at) THEN
    DATE(created_at)
  -- Sinon garder la date actuelle
  ELSE date
END
WHERE statut = 'validee' 
  AND invoice_number IS NOT NULL
  AND created_at IS NOT NULL;

-- Fonction de nettoyage
DROP FUNCTION IF EXISTS extract_year_from_invoice_number(TEXT);