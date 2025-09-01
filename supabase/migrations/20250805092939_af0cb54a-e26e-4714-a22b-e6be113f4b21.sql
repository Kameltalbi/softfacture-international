-- Supprimer temporairement le trigger problématique et recréer la logique de numérotation
DROP TRIGGER IF EXISTS generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS trigger_generate_sequential_invoice_number ON public.invoices;

-- Créer une fonction simplifiée pour la génération de numéros de facture
CREATE OR REPLACE FUNCTION public.simple_invoice_number_generation()
RETURNS TRIGGER AS $$
DECLARE
  current_year INTEGER;
  max_number INTEGER;
  new_number INTEGER;
  formatted_number TEXT;
  org_id UUID;
BEGIN
  -- Si un numéro est déjà fourni, ne pas le modifier
  IF NEW.invoice_number IS NOT NULL AND trim(NEW.invoice_number) != '' THEN
    RETURN NEW;
  END IF;
  
  org_id := NEW.organization_id;
  current_year := EXTRACT(year FROM COALESCE(NEW.date, CURRENT_DATE));
  
  -- Récupérer le plus grand numéro existant pour cette année et organisation
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN invoice_number ~ ('^F' || current_year || '-[0-9]{4}$')
        THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{4}$') AS INTEGER)
        ELSE 0 
      END
    ), 
    0
  ) INTO max_number
  FROM public.invoices 
  WHERE organization_id = org_id
  AND EXTRACT(year FROM COALESCE(date, created_at)) = current_year
  AND invoice_number IS NOT NULL
  AND NOT COALESCE(est_annulee, false);
  
  -- Le nouveau numéro sera max + 1
  new_number := max_number + 1;
  formatted_number := 'F' || current_year || '-' || LPAD(new_number::TEXT, 4, '0');
  
  -- Vérifier l'unicité et incrémenter si nécessaire
  WHILE EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE invoice_number = formatted_number 
    AND organization_id = org_id
    AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) LOOP
    new_number := new_number + 1;
    formatted_number := 'F' || current_year || '-' || LPAD(new_number::TEXT, 4, '0');
  END LOOP;
  
  NEW.invoice_number := formatted_number;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le nouveau trigger
CREATE TRIGGER simple_invoice_number_trigger
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.simple_invoice_number_generation();