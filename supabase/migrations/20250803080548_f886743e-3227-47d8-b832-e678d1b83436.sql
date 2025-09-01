-- Modifier le trigger pour mettre à jour le stock dès la création de facture
-- même en statut "unpaid" (brouillon)

CREATE OR REPLACE FUNCTION public.handle_invoice_stock_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  invoice_item RECORD;
  current_stock INTEGER;
  new_stock INTEGER;
BEGIN
  -- Mettre à jour le stock pour toutes les factures dès leur création
  -- (même en statut unpaid/brouillon)
  FOR invoice_item IN 
    SELECT 
      ii.product_id,
      ii.quantity,
      ii.description,
      p.track_stock,
      p.stock_quantity as current_stock_qty,
      p.name as product_name
    FROM public.invoice_items ii
    LEFT JOIN public.products p ON p.id = ii.product_id
    WHERE ii.invoice_id = NEW.id
    AND ii.product_id IS NOT NULL
  LOOP
    IF invoice_item.track_stock = true THEN
      current_stock := COALESCE(invoice_item.current_stock_qty, 0);
      new_stock := current_stock - invoice_item.quantity;
      
      -- Empêcher le stock négatif si configuré
      IF new_stock < 0 THEN
        -- Vérifier les paramètres globaux pour allow_negative_stock
        DECLARE
          allow_negative BOOLEAN;
        BEGIN
          SELECT COALESCE(allow_negative_stock, false) INTO allow_negative
          FROM public.global_settings 
          WHERE organization_id = NEW.organization_id;
          
          IF NOT COALESCE(allow_negative, false) THEN
            new_stock := 0;
          END IF;
        END;
      END IF;
      
      -- Mettre à jour le stock du produit
      UPDATE public.products
      SET stock_quantity = new_stock,
          updated_at = now()
      WHERE id = invoice_item.product_id;
      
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
        invoice_item.product_id,
        'out',
        invoice_item.quantity,
        'invoice',
        NEW.id,
        'Vente facturée',
        format('Facture %s - %s', NEW.invoice_number, invoice_item.description),
        auth.uid()
      );
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$;

-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS handle_invoice_stock_on_insert_trigger ON public.invoices;

-- Créer le nouveau trigger qui se déclenche après l'insertion d'une facture
CREATE TRIGGER handle_invoice_stock_on_insert_trigger
  AFTER INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_invoice_stock_on_insert();