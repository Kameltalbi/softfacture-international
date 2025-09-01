-- Fix the foreign key constraint issue by making created_by nullable and handling missing profiles
ALTER TABLE public.stock_movements 
ALTER COLUMN created_by DROP NOT NULL;

-- Update the trigger to handle cases where the user might not have a profile
CREATE OR REPLACE FUNCTION public.update_stock_on_invoice_status_change()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  current_stock INTEGER;
  user_exists BOOLEAN;
BEGIN
  -- Only process when status changes to 'sent' or 'paid'
  IF NEW.status IN ('sent', 'paid') AND (OLD.status IS NULL OR OLD.status NOT IN ('sent', 'paid')) THEN
    
    -- Check if user exists in profiles table
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE user_id = auth.uid()) INTO user_exists;
    
    -- Process each invoice item that has a product
    FOR item IN 
      SELECT ii.product_id, ii.quantity, p.stock_quantity, p.track_stock, ii.description
      FROM public.invoice_items ii
      LEFT JOIN public.products p ON p.id = ii.product_id
      WHERE ii.invoice_id = NEW.id 
        AND ii.product_id IS NOT NULL
        AND p.track_stock = true
    LOOP
      current_stock := COALESCE(item.stock_quantity, 0);
      
      -- Update product stock (subtract sold quantity)
      UPDATE public.products 
      SET stock_quantity = GREATEST(0, current_stock - item.quantity),
          updated_at = now()
      WHERE id = item.product_id;
      
      -- Create stock movement record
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
        item.product_id,
        'out',
        item.quantity,
        'invoice',
        NEW.id,
        'Vente facturée',
        format('Facture %s - %s', NEW.invoice_number, item.description),
        CASE WHEN user_exists THEN auth.uid() ELSE NULL END
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;