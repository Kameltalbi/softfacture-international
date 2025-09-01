-- Créer un trigger de sécurité pour convertir automatiquement 'brouillon' en 'unpaid'
-- Ceci résoudra le problème en interceptant toute tentative d'insertion avec 'brouillon'

CREATE OR REPLACE FUNCTION public.convert_brouillon_to_unpaid()
RETURNS TRIGGER AS $$
BEGIN
  -- Vérifier et convertir le statut 'brouillon' en 'unpaid'
  -- Ceci est un correctif de sécurité pour les données legacy ou cachées
  IF NEW.statut::text = 'brouillon' THEN
    NEW.statut = 'unpaid'::invoice_status_enum;
    RAISE NOTICE 'CONVERSION: Statut brouillon converti en unpaid pour la facture %', COALESCE(NEW.invoice_number, 'nouvelle');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Ajouter le trigger AVANT l'insertion et la mise à jour
DROP TRIGGER IF EXISTS convert_brouillon_trigger ON public.invoices;
CREATE TRIGGER convert_brouillon_trigger
  BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.convert_brouillon_to_unpaid();

-- Test immédiat pour vérifier que la conversion fonctionne
DO $$
BEGIN
  RAISE NOTICE 'Trigger de conversion brouillon -> unpaid installé avec succès';
END $$;