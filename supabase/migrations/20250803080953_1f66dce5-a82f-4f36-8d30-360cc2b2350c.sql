-- Modifier le trigger pour gérer le cas où auth.uid() peut être NULL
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
  
  -- Créer un mouvement de stock (sans created_by si pas d'utilisateur authentifié)
  INSERT INTO public.stock_movements (
    organization_id,
    product_id,
    movement_type,
    quantity,
    reference_type,
    reference_id,
    reason,
    notes
  ) VALUES (
    NEW.organization_id,
    NEW.product_id,
    'out',
    NEW.quantity,
    'invoice',
    NEW.invoice_id,
    'Vente facturée',
    format('Facture %s - %s', COALESCE(invoice_info.invoice_number, 'N/A'), NEW.description)
  );
  
  RETURN NEW;
END;
$$;