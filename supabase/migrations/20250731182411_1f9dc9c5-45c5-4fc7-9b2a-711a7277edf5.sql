-- Migration pour corriger les dates des factures manuellement (corrigée)

-- Fonction pour corriger une facture spécifique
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

-- Fonction pour afficher les factures qui pourraient avoir des dates incorrectes
CREATE OR REPLACE FUNCTION show_suspicious_invoice_dates()
RETURNS TABLE(
  invoice_number TEXT,
  invoice_date DATE,
  created_at TIMESTAMP WITH TIME ZONE,
  suggested_year INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.invoice_number,
    i.date as invoice_date,
    i.created_at,
    CASE 
      WHEN i.invoice_number ~ '^F2024' THEN 2024
      WHEN i.invoice_number ~ '^F2023' THEN 2023
      ELSE EXTRACT(year FROM i.created_at)::INTEGER
    END as suggested_year
  FROM public.invoices i
  WHERE i.statut = 'validee'
  ORDER BY i.created_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;