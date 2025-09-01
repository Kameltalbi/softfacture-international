-- Réactiver seulement les triggers qui ont été supprimés
-- Trigger pour les nouvelles factures (diminue le stock automatiquement)
CREATE TRIGGER trigger_invoice_stock_insert
  AFTER INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_stock_on_insert();

-- Trigger pour les changements de statut (annulation = restaure le stock)
CREATE TRIGGER trigger_invoice_stock_update
  AFTER UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_stock_on_update();

-- Trigger pour la validation du stock avant changement de statut
CREATE TRIGGER trigger_validate_invoice_stock
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION validate_invoice_before_status_change();