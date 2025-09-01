-- Migration pour corriger les dates des factures manuellement

-- Si vous voulez remettre une facture spécifique à une date de 2024
-- Exemple pour corriger des factures qui devraient être de 2024 :

-- EXEMPLE : Pour corriger une facture spécifique (remplacez le numéro par le bon)
-- UPDATE public.invoices 
-- SET date = '2024-12-15'  -- Date que vous voulez
-- WHERE invoice_number = 'F2025-00001';  -- Numéro de la facture à corriger

-- POUR CORRIGER EN MASSE : Si vous avez une plage de factures à corriger
-- Par exemple, si les factures F2025-00001 à F2025-00020 devraient être de décembre 2024 :
-- UPDATE public.invoices 
-- SET date = '2024-12-01'
-- WHERE invoice_number ~ '^F2025-000(0[1-9]|1[0-9]|20)$';

-- Fonction pour corriger une facture spécifique (à utiliser si besoin)
CREATE OR REPLACE FUNCTION correct_invoice_date(
  p_invoice_number TEXT, 
  p_new_date DATE
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.invoices 
  SET date = p_new_date,
      updated_at = now()
  WHERE invoice_number = p_invoice_number;
  
  RAISE NOTICE 'Facture % mise à jour avec la date %', p_invoice_number, p_new_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- EXEMPLE D'UTILISATION :
-- SELECT correct_invoice_date('F2025-00001', '2024-12-15');

-- Afficher les factures qui pourraient avoir besoin d'être corrigées
-- Cette requête vous aide à identifier les factures à corriger
CREATE OR REPLACE FUNCTION show_suspicious_invoice_dates()
RETURNS TABLE(
  invoice_number TEXT,
  current_date DATE,
  created_at TIMESTAMP WITH TIME ZONE,
  suggested_year INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.invoice_number,
    i.date,
    i.created_at,
    CASE 
      WHEN i.invoice_number ~ '^F2024' THEN 2024
      WHEN i.invoice_number ~ '^F2023' THEN 2023
      ELSE EXTRACT(year FROM i.created_at)::INTEGER
    END as suggested_year
  FROM public.invoices i
  WHERE i.statut = 'validee'
  AND (
    -- Factures avec numéro 2024 mais date 2025
    (i.invoice_number ~ '^F2024' AND EXTRACT(year FROM i.date) != 2024)
    OR
    -- Factures créées en 2024 mais datées en 2025
    (EXTRACT(year FROM i.created_at) = 2024 AND EXTRACT(year FROM i.date) != 2024)
  )
  ORDER BY i.created_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Exécuter pour voir les factures suspectes
SELECT * FROM show_suspicious_invoice_dates();