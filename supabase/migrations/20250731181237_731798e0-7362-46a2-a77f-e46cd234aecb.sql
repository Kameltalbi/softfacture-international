-- Nettoyer les données incohérentes : les factures en brouillon ne peuvent pas être signées
UPDATE public.invoices 
SET is_signed = false 
WHERE statut = 'brouillon' AND is_signed = true;

-- Ajouter une contrainte pour éviter ce problème à l'avenir
CREATE OR REPLACE FUNCTION check_signed_status_consistency()
RETURNS TRIGGER AS $$
BEGIN
  -- Une facture en brouillon ne peut pas être signée
  IF NEW.statut = 'brouillon' AND NEW.is_signed = true THEN
    NEW.is_signed = false;
  END IF;
  
  -- Une facture signée doit être au minimum validée
  IF NEW.is_signed = true AND NEW.statut = 'brouillon' THEN
    RAISE EXCEPTION 'Une facture en brouillon ne peut pas être signée';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger
DROP TRIGGER IF EXISTS enforce_signed_status_consistency ON public.invoices;
CREATE TRIGGER enforce_signed_status_consistency
  BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION check_signed_status_consistency();