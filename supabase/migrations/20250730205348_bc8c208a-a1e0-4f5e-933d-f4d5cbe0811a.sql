-- Recréer le trigger manquant pour la génération automatique des numéros de factures
CREATE TRIGGER generate_invoice_number_trigger
  BEFORE INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_sequential_invoice_number();

-- Vérifier qu'il n'y a pas de conflits dans les numéros existants
SELECT 
  invoice_number, 
  COUNT(*) as count,
  array_agg(id) as invoice_ids
FROM public.invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND NOT est_annulee
GROUP BY invoice_number 
HAVING COUNT(*) > 1;