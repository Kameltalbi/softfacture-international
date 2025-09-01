-- Supprimer l'ancien trigger sur les factures
DROP TRIGGER IF EXISTS handle_invoice_stock_on_insert_trigger ON public.invoices;

-- Créer un trigger sur les invoice_items au lieu des factures
CREATE OR REPLACE FUNCTION public.handle_invoice_item_stock_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  current_stock INTEGER;
  new_stock INTEGER;
  product_info RECORD;
  invoice_info RECORD;
  allow_negative BOOLEAN;
BEGIN
  -- Récupérer les infos du produit
  SELECT 
    p.track_stock,
    p.stock_quantity,
    p.name as product_name
  INTO product_info
  FROM public.products p
  WHERE p.id = NEW.product_id;
  
  -- Si le produit n'existe pas ou n'a pas de suivi de stock, ne rien faire
  IF NOT FOUND OR NOT product_info.track_stock THEN
    RETURN NEW;
  END IF;
  
  -- Récupérer les infos de la facture pour l'organization_id
  SELECT organization_id, invoice_number
  INTO invoice_info
  FROM public.invoices
  WHERE id = NEW.invoice_id;
  
  -- Vérifier les paramètres de stock négatif
  SELECT COALESCE(allow_negative_stock, false) INTO allow_negative
  FROM public.global_settings 
  WHERE organization_id = invoice_info.organization_id;
  
  current_stock := COALESCE(product_info.stock_quantity, 0);
  new_stock := current_stock - NEW.quantity;
  
  -- Empêcher le stock négatif si configuré
  IF new_stock < 0 AND NOT COALESCE(allow_negative, false) THEN
    new_stock := 0;
  END IF;
  
  -- Mettre à jour le stock du produit
  UPDATE public.products
  SET stock_quantity = new_stock,
      updated_at = now()
  WHERE id = NEW.product_id;
  
  -- Créer un mouvement de stock
  INSERT INTO public.stock_movements (
    organization_id,
    product_id,
    movement_type,
    quantity,
    reference_type,
    reference_id,
    reason,
    notes,
    created_by
  ) VALUES (
    NEW.organization_id,
    NEW.product_id,
    'out',
    NEW.quantity,
    'invoice',
    NEW.invoice_id,
    'Vente facturée',
    format('Facture %s - %s', COALESCE(invoice_info.invoice_number, 'N/A'), NEW.description),
    auth.uid()
  );
  
  RETURN NEW;
END;
$$;

-- Créer le trigger sur les invoice_items
CREATE TRIGGER handle_invoice_item_stock_update_trigger
  AFTER INSERT ON public.invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_invoice_item_stock_update();