-- Create stock_movements table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'stock_movements') THEN
    CREATE TABLE public.stock_movements (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id UUID NOT NULL,
      product_id UUID NOT NULL,
      movement_type TEXT NOT NULL CHECK (movement_type IN ('invoice', 'invoice_cancelled', 'credit_note', 'manual', 'stock_entry', 'stock_exit')),
      quantity NUMERIC NOT NULL,
      reference_type TEXT,
      reference_id UUID,
      reason TEXT,
      notes TEXT,
      created_by UUID,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
    );

    -- Add RLS policies for stock_movements
    ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

    CREATE POLICY "Users can view their organization's stock movements" 
    ON public.stock_movements 
    FOR SELECT 
    USING (organization_id = get_user_organization_id());

    CREATE POLICY "Users can insert stock movements in their organization" 
    ON public.stock_movements 
    FOR INSERT 
    WITH CHECK (organization_id = get_user_organization_id());

    CREATE POLICY "Users can update their organization's stock movements" 
    ON public.stock_movements 
    FOR UPDATE 
    USING (organization_id = get_user_organization_id());

    CREATE POLICY "Users can delete their organization's stock movements" 
    ON public.stock_movements 
    FOR DELETE 
    USING (organization_id = get_user_organization_id());
  END IF;
END $$;

-- Add allow_negative_stock to global_settings if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'global_settings' 
    AND column_name = 'allow_negative_stock'
  ) THEN
    ALTER TABLE public.global_settings 
    ADD COLUMN allow_negative_stock BOOLEAN NOT NULL DEFAULT false;
  END IF;
END $$;

-- Function to update product stock safely
CREATE OR REPLACE FUNCTION public.update_product_stock(
  p_product_id UUID,
  p_quantity_change NUMERIC,
  p_movement_type TEXT,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id UUID DEFAULT NULL,
  p_reason TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_org_id UUID;
  v_current_stock NUMERIC;
  v_new_stock NUMERIC;
  v_allow_negative BOOLEAN;
  v_track_stock BOOLEAN;
BEGIN
  -- Get organization ID from current user
  v_org_id := get_user_organization_id();
  
  -- Get product details
  SELECT stock_quantity, track_stock, organization_id 
  INTO v_current_stock, v_track_stock, v_org_id
  FROM public.products 
  WHERE id = p_product_id AND organization_id = v_org_id;
  
  -- Exit if product not found or stock tracking disabled
  IF NOT FOUND OR NOT v_track_stock THEN
    RETURN;
  END IF;
  
  -- Calculate new stock level
  v_new_stock := COALESCE(v_current_stock, 0) + p_quantity_change;
  
  -- Check if negative stock is allowed
  SELECT COALESCE(allow_negative_stock, false) INTO v_allow_negative
  FROM public.global_settings 
  WHERE organization_id = v_org_id;
  
  -- Prevent negative stock if not allowed
  IF NOT v_allow_negative AND v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock insuffisant. Stock actuel: %, Quantité demandée: %', 
      v_current_stock, ABS(p_quantity_change);
  END IF;
  
  -- Update product stock
  UPDATE public.products 
  SET stock_quantity = v_new_stock,
      updated_at = now()
  WHERE id = p_product_id;
  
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
    v_org_id,
    p_product_id,
    p_movement_type,
    p_quantity_change,
    p_reference_type,
    p_reference_id,
    p_reason,
    p_notes,
    auth.uid()
  );
END;
$$;

-- Function to process stock updates for invoice items
CREATE OR REPLACE FUNCTION public.process_invoice_stock_updates(p_invoice_id UUID, p_movement_type TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_invoice_record RECORD;
  v_item_record RECORD;
  v_quantity_multiplier NUMERIC;
BEGIN
  -- Get invoice details
  SELECT * INTO v_invoice_record
  FROM public.invoices 
  WHERE id = p_invoice_id AND organization_id = get_user_organization_id();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Facture introuvable';
  END IF;
  
  -- Set quantity multiplier based on movement type
  CASE p_movement_type
    WHEN 'invoice' THEN v_quantity_multiplier := -1; -- Decrease stock
    WHEN 'invoice_cancelled' THEN v_quantity_multiplier := 1; -- Restore stock
    ELSE RAISE EXCEPTION 'Type de mouvement invalide: %', p_movement_type;
  END CASE;
  
  -- Process each invoice item
  FOR v_item_record IN 
    SELECT ii.*, p.track_stock, p.name as product_name
    FROM public.invoice_items ii
    LEFT JOIN public.products p ON p.id = ii.product_id
    WHERE ii.invoice_id = p_invoice_id
    AND p.track_stock = true -- Only process tracked items
  LOOP
    -- Update stock for this product
    PERFORM update_product_stock(
      v_item_record.product_id,
      v_item_record.quantity * v_quantity_multiplier,
      p_movement_type,
      'invoice',
      p_invoice_id,
      CASE p_movement_type
        WHEN 'invoice' THEN 'Vente facturée'
        WHEN 'invoice_cancelled' THEN 'Annulation facture'
      END,
      format('Facture %s - %s', v_invoice_record.invoice_number, v_item_record.description)
    );
  END LOOP;
END;
$$;

-- Function to validate stock before invoice creation/validation
CREATE OR REPLACE FUNCTION public.validate_invoice_stock(p_invoice_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_allow_negative BOOLEAN;
  v_item_record RECORD;
  v_org_id UUID;
BEGIN
  v_org_id := get_user_organization_id();
  
  -- Check if negative stock is allowed
  SELECT COALESCE(allow_negative_stock, false) INTO v_allow_negative
  FROM public.global_settings 
  WHERE organization_id = v_org_id;
  
  -- If negative stock is allowed, no validation needed
  IF v_allow_negative THEN
    RETURN true;
  END IF;
  
  -- Check each tracked item
  FOR v_item_record IN 
    SELECT ii.quantity, ii.description, p.stock_quantity, p.name, p.track_stock
    FROM public.invoice_items ii
    LEFT JOIN public.products p ON p.id = ii.product_id
    WHERE ii.invoice_id = p_invoice_id
    AND p.track_stock = true
  LOOP
    IF COALESCE(v_item_record.stock_quantity, 0) < v_item_record.quantity THEN
      RAISE EXCEPTION 'Stock insuffisant pour le produit "%". Stock disponible: %, Quantité demandée: %', 
        v_item_record.name, 
        COALESCE(v_item_record.stock_quantity, 0), 
        v_item_record.quantity;
    END IF;
  END LOOP;
  
  RETURN true;
END;
$$;

-- Function to process credit note stock updates
CREATE OR REPLACE FUNCTION public.process_credit_note_stock_updates(p_credit_note_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_credit_note_record RECORD;
  v_item_record RECORD;
BEGIN
  -- Get credit note details
  SELECT * INTO v_credit_note_record
  FROM public.credit_notes 
  WHERE id = p_credit_note_id AND organization_id = get_user_organization_id();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Avoir introuvable';
  END IF;
  
  -- Process each credit note item (restore stock)
  FOR v_item_record IN 
    SELECT cni.*, p.track_stock, p.name as product_name
    FROM public.credit_note_items cni
    LEFT JOIN public.products p ON p.id = cni.product_id
    WHERE cni.credit_note_id = p_credit_note_id
    AND p.track_stock = true -- Only process tracked items
  LOOP
    -- Increase stock for returned items
    PERFORM update_product_stock(
      v_item_record.product_id,
      v_item_record.quantity, -- Positive quantity to increase stock
      'credit_note',
      'credit_note',
      p_credit_note_id,
      'Retour marchandise',
      format('Avoir %s - %s', v_credit_note_record.credit_note_number, v_item_record.description)
    );
  END LOOP;
END;
$$;

-- Trigger function for automatic stock updates on invoice insert
CREATE OR REPLACE FUNCTION public.handle_invoice_stock_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Process stock updates immediately on invoice creation
  PERFORM process_invoice_stock_updates(NEW.id, 'invoice');
  RETURN NEW;
END;
$$;

-- Trigger function for stock updates on invoice status changes
CREATE OR REPLACE FUNCTION public.handle_invoice_stock_on_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Handle invoice cancellation (status change to 'cancelled')
  IF OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
    -- Restore stock for cancelled invoice
    PERFORM process_invoice_stock_updates(NEW.id, 'invoice_cancelled');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger function for credit note stock updates
CREATE OR REPLACE FUNCTION public.handle_credit_note_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Process stock restoration for new credit notes
    PERFORM process_credit_note_stock_updates(NEW.id);
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_invoice_stock_insert ON public.invoices;
CREATE TRIGGER trigger_invoice_stock_insert
  AFTER INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_stock_on_insert();

DROP TRIGGER IF EXISTS trigger_invoice_stock_update ON public.invoices;
CREATE TRIGGER trigger_invoice_stock_update
  AFTER UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_stock_on_update();

DROP TRIGGER IF EXISTS trigger_credit_note_stock ON public.credit_notes;
CREATE TRIGGER trigger_credit_note_stock
  AFTER INSERT ON public.credit_notes
  FOR EACH ROW
  EXECUTE FUNCTION handle_credit_note_stock();

-- Enhanced invoice validation trigger that includes stock validation
CREATE OR REPLACE FUNCTION public.validate_invoice_before_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only validate when changing from unpaid to sent/paid
  IF OLD.status = 'unpaid' AND NEW.status IN ('sent', 'paid') THEN
    -- Validate stock levels before allowing status change
    PERFORM validate_invoice_stock(NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_validate_invoice_stock ON public.invoices;
CREATE TRIGGER trigger_validate_invoice_stock
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION validate_invoice_before_status_change();