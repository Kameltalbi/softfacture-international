-- =====================================================
-- COMPLETE STOCK MANAGEMENT SYSTEM FIX
-- Migration: 20250108000005_fix_stock_management_complete.sql
-- =====================================================

-- 1. First, let's fix the authentication issue by creating a proper function
CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    org_id UUID;
BEGIN
    -- Try to get organization_id from JWT
    org_id := (auth.jwt() ->> 'organization_id')::UUID;
    
    -- If JWT doesn't have organization_id, try to get it from user's profile
    IF org_id IS NULL THEN
        SELECT organization_id INTO org_id
        FROM public.profiles
        WHERE id = auth.uid();
    END IF;
    
    -- If still NULL, try to get it from user's organization_memberships
    IF org_id IS NULL THEN
        SELECT organization_id INTO org_id
        FROM public.organization_memberships
        WHERE user_id = auth.uid()
        LIMIT 1;
    END IF;
    
    RETURN org_id;
END;
$function$;

-- 2. Update products table to ensure track_stock column exists and has proper defaults
DO $$
BEGIN
    -- Add track_stock column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' 
        AND column_name = 'track_stock'
    ) THEN
        ALTER TABLE public.products ADD COLUMN track_stock BOOLEAN DEFAULT false;
    END IF;
    
    -- Update existing products to have track_stock = true if they have stock_quantity > 0
    UPDATE public.products 
    SET track_stock = true 
    WHERE stock_quantity > 0 AND track_stock IS NULL;
    
    -- Set track_stock = false for products with no stock
    UPDATE public.products 
    SET track_stock = false 
    WHERE (stock_quantity = 0 OR stock_quantity IS NULL) AND track_stock IS NULL;
END $$;

-- 3. Create comprehensive stock update function for invoice creation
CREATE OR REPLACE FUNCTION update_stock_on_invoice_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
    product_tracks_stock BOOLEAN;
    allow_negative_stock BOOLEAN;
BEGIN
    -- Get organization settings for negative stock
    SELECT COALESCE(allow_negative_stock, false) INTO allow_negative_stock
    FROM public.organization_settings
    WHERE organization_id = NEW.organization_id;
    
    RAISE NOTICE 'Invoice % created, checking stock levels', NEW.id;
    
    -- Loop through all invoice items
    FOR invoice_item IN 
        SELECT 
            ii.product_id,
            ii.quantity,
            ii.description,
            p.name as product_name,
            p.track_stock,
            p.stock_quantity as current_stock_qty
        FROM public.invoice_items ii
        LEFT JOIN public.products p ON p.id = ii.product_id
        WHERE ii.invoice_id = NEW.id
        AND ii.product_id IS NOT NULL
    LOOP
        -- Check if product exists and has stock tracking enabled
        IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
            current_stock := COALESCE(invoice_item.current_stock_qty, 0);
            
            -- Check if we have enough stock (unless negative stock is allowed)
            IF NOT allow_negative_stock AND current_stock < invoice_item.quantity THEN
                RAISE EXCEPTION 'Insufficient stock for product % (ID: %). Available: %, Requested: %', 
                    invoice_item.product_name, invoice_item.product_id, current_stock, invoice_item.quantity;
            END IF;
            
            -- Calculate new stock (deduct sold quantity)
            new_stock := current_stock - invoice_item.quantity;
            
            -- Prevent negative stock if not allowed
            IF NOT allow_negative_stock AND new_stock < 0 THEN
                new_stock := 0;
            END IF;
            
            -- Update product stock
            UPDATE public.products
            SET stock_quantity = new_stock,
                updated_at = now()
            WHERE id = invoice_item.product_id;
            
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
                invoice_item.product_id,
                'out',
                invoice_item.quantity,
                'invoice',
                NEW.id,
                'Vente facturée',
                format('Facture %s - %s', NEW.invoice_number, invoice_item.description),
                auth.uid()
            );
            
            RAISE NOTICE 'Stock updated for product %: % -> % (sold: %)', 
                invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
        ELSE
            IF invoice_item.product_id IS NULL THEN
                RAISE NOTICE 'Invoice item has no product_id, skipping stock update';
            ELSE
                RAISE NOTICE 'Product % has stock tracking disabled, skipping stock update', invoice_item.product_name;
            END IF;
        END IF;
    END LOOP;
    
    RETURN NEW;
END;
$function$;

-- 4. Create function to restore stock when invoice is cancelled
CREATE OR REPLACE FUNCTION restore_stock_on_invoice_cancellation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
BEGIN
    -- Only process when status changes to 'cancelled' from a valid status
    IF OLD.status IN ('unpaid', 'sent', 'paid') AND NEW.status = 'cancelled' THEN
        RAISE NOTICE 'Invoice % cancelled, restoring stock levels', NEW.id;
        
        -- Loop through all invoice items
        FOR invoice_item IN 
            SELECT 
                ii.product_id,
                ii.quantity,
                ii.description,
                p.name as product_name,
                p.track_stock,
                p.stock_quantity as current_stock_qty
            FROM public.invoice_items ii
            LEFT JOIN public.products p ON p.id = ii.product_id
            WHERE ii.invoice_id = NEW.id
            AND ii.product_id IS NOT NULL
        LOOP
            -- Check if product exists and has stock tracking enabled
            IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
                current_stock := COALESCE(invoice_item.current_stock_qty, 0);
                
                -- Calculate new stock (restore cancelled quantity)
                new_stock := current_stock + invoice_item.quantity;
                
                -- Update product stock
                UPDATE public.products
                SET stock_quantity = new_stock,
                    updated_at = now()
                WHERE id = invoice_item.product_id;
                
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
                    invoice_item.product_id,
                    'in',
                    invoice_item.quantity,
                    'invoice',
                    NEW.id,
                    'Annulation facture',
                    format('Facture annulée %s - %s', NEW.invoice_number, invoice_item.description),
                    auth.uid()
                );
                
                RAISE NOTICE 'Stock restored for product %: % -> % (restored: %)', 
                    invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
            END IF;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 5. Create function to handle credit note stock updates
CREATE OR REPLACE FUNCTION update_stock_on_credit_note_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    credit_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
    product_tracks_stock BOOLEAN;
BEGIN
    -- Only process if credit note is linked to an invoice
    IF NEW.invoice_id IS NOT NULL THEN
        RAISE NOTICE 'Credit note % created for invoice %, updating stock levels', NEW.id, NEW.invoice_id;
        
        -- Loop through all credit note items
        FOR credit_item IN 
            SELECT 
                cni.product_id,
                cni.quantity,
                cni.description,
                p.name as product_name,
                p.track_stock,
                p.stock_quantity as current_stock_qty
            FROM public.credit_note_items cni
            LEFT JOIN public.products p ON p.id = cni.product_id
            WHERE cni.credit_note_id = NEW.id
            AND cni.product_id IS NOT NULL
        LOOP
            -- Check if product exists and has stock tracking enabled
            IF credit_item.product_id IS NOT NULL AND credit_item.track_stock = true THEN
                current_stock := COALESCE(credit_item.current_stock_qty, 0);
                
                -- Calculate new stock (increase for returned items)
                new_stock := current_stock + credit_item.quantity;
                
                -- Update product stock
                UPDATE public.products
                SET stock_quantity = new_stock,
                    updated_at = now()
                WHERE id = credit_item.product_id;
                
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
                    credit_item.product_id,
                    'in',
                    credit_item.quantity,
                    'credit_note',
                    NEW.id,
                    'Retour client',
                    format('Avoir %s - %s', NEW.credit_note_number, credit_item.description),
                    auth.uid()
                );
                
                RAISE NOTICE 'Stock increased for product %: % -> % (returned: %)', 
                    credit_item.product_name, current_stock, new_stock, credit_item.quantity;
            ELSE
                IF credit_item.product_id IS NULL THEN
                    RAISE NOTICE 'Credit note item has no product_id, skipping stock update';
                ELSE
                    RAISE NOTICE 'Product % has stock tracking disabled, skipping stock update', credit_item.product_name;
                END IF;
            END IF;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 6. Create triggers for automatic stock management
DROP TRIGGER IF EXISTS update_stock_on_invoice_creation_trigger ON public.invoices;
CREATE TRIGGER update_stock_on_invoice_creation_trigger
    AFTER INSERT ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION update_stock_on_invoice_creation();

DROP TRIGGER IF EXISTS restore_stock_on_invoice_cancellation_trigger ON public.invoices;
CREATE TRIGGER restore_stock_on_invoice_cancellation_trigger
    AFTER UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION restore_stock_on_invoice_cancellation();

DROP TRIGGER IF EXISTS update_stock_on_credit_note_creation_trigger ON public.credit_notes;
CREATE TRIGGER update_stock_on_credit_note_creation_trigger
    AFTER INSERT ON public.credit_notes
    FOR EACH ROW
    EXECUTE FUNCTION update_stock_on_credit_note_creation();

-- 7. Create function to manually sync stock for existing invoices
CREATE OR REPLACE FUNCTION sync_stock_for_existing_invoices()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_record RECORD;
    updated_count INTEGER := 0;
    error_count INTEGER := 0;
    org_id UUID;
BEGIN
    -- Get user's organization
    org_id := get_user_organization_id();
    
    IF org_id IS NULL THEN
        RAISE EXCEPTION 'Could not determine user organization';
    END IF;
    
    -- Process all invoices that haven't had stock updated yet
    FOR invoice_record IN 
        SELECT 
            i.id,
            i.invoice_number,
            i.status
        FROM public.invoices i
        WHERE i.status IN ('unpaid', 'sent', 'paid')
        AND i.organization_id = org_id
        AND NOT EXISTS (
            SELECT 1 FROM public.stock_movements 
            WHERE reference_id = i.id 
            AND reference_type = 'invoice'
        )
        ORDER BY i.created_at
    LOOP
        BEGIN
            -- Call the stock update function for each invoice
            PERFORM update_stock_for_single_invoice(invoice_record.id);
            updated_count := updated_count + 1;
        EXCEPTION WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE WARNING 'Error processing invoice %: %', invoice_record.invoice_number, SQLERRM;
        END;
    END LOOP;
    
    RETURN format('Stock sync completed: %s invoices processed, %s errors', updated_count, error_count);
END;
$function$;

-- 8. Create helper function for single invoice stock update
CREATE OR REPLACE FUNCTION update_stock_for_single_invoice(invoice_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
    invoice_record RECORD;
    org_id UUID;
BEGIN
    -- Get user's organization
    org_id := get_user_organization_id();
    
    -- Get invoice details
    SELECT * INTO invoice_record
    FROM public.invoices
    WHERE id = invoice_id
    AND organization_id = org_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice not found or access denied';
    END IF;
    
    -- Check if stock was already updated for this invoice
    IF EXISTS (
        SELECT 1 FROM public.stock_movements 
        WHERE reference_id = invoice_id 
        AND reference_type = 'invoice'
    ) THEN
        RAISE NOTICE 'Stock already updated for invoice %, skipping', invoice_record.invoice_number;
        RETURN;
    END IF;
    
    RAISE NOTICE 'Updating stock for invoice %', invoice_record.invoice_number;
    
    -- Loop through all invoice items
    FOR invoice_item IN 
        SELECT 
            ii.product_id,
            ii.quantity,
            ii.description,
            p.name as product_name,
            p.track_stock,
            p.stock_quantity as current_stock_qty
        FROM public.invoice_items ii
        LEFT JOIN public.products p ON p.id = ii.product_id
        WHERE ii.invoice_id = invoice_id
        AND ii.product_id IS NOT NULL
    LOOP
        -- Check if product exists and has stock tracking enabled
        IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
            current_stock := COALESCE(invoice_item.current_stock_qty, 0);
            
            -- Calculate new stock (deduct sold quantity)
            new_stock := current_stock - invoice_item.quantity;
            
            -- Prevent negative stock
            IF new_stock < 0 THEN
                RAISE WARNING 'Product % (ID: %) stock would go negative: current=% - sold=% = new=%', 
                    invoice_item.product_name, invoice_item.product_id, current_stock, invoice_item.quantity, new_stock;
                new_stock := 0;
            END IF;
            
            -- Update product stock
            UPDATE public.products
            SET stock_quantity = new_stock,
                updated_at = now()
            WHERE id = invoice_item.product_id;
            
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
                invoice_record.organization_id,
                invoice_item.product_id,
                'out',
                invoice_item.quantity,
                'invoice',
                invoice_id,
                'Vente facturée (sync)',
                format('Facture %s - %s', invoice_record.invoice_number, invoice_item.description),
                auth.uid()
            );
            
            RAISE NOTICE 'Stock updated for product %: % -> % (sold: %)', 
                invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
        END IF;
    END LOOP;
END;
$function$;

-- 9. Create organization settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
    allow_negative_stock BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(organization_id)
);

-- 10. Update stock_movements table to support new movement types
ALTER TABLE public.stock_movements 
DROP CONSTRAINT IF EXISTS stock_movements_movement_type_check;

ALTER TABLE public.stock_movements 
ADD CONSTRAINT stock_movements_movement_type_check 
CHECK (movement_type IN ('in', 'out', 'adjustment', 'inventory'));

-- 11. Update stock_movements table to support new reference types
ALTER TABLE public.stock_movements 
DROP CONSTRAINT IF EXISTS stock_movements_reference_type_check;

ALTER TABLE public.stock_movements 
ADD CONSTRAINT stock_movements_reference_type_check 
CHECK (reference_type IN ('invoice', 'delivery_note', 'purchase_order', 'adjustment', 'inventory', 'credit_note'));

-- 12. Create RLS policies for stock_movements
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "Users can view their organization stock movements" ON public.stock_movements;
    DROP POLICY IF EXISTS "System can insert stock movements" ON public.stock_movements;
    
    -- Create new policies
    CREATE POLICY "Users can view their organization stock movements"
    ON public.stock_movements FOR SELECT
    USING (organization_id = get_user_organization_id());
    
    CREATE POLICY "System can insert stock movements"
    ON public.stock_movements FOR INSERT
    WITH CHECK (true);
END $$;

-- 13. Enable RLS on stock_movements
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- 14. Create RLS policies for organization_settings
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "Users can view their organization settings" ON public.organization_settings;
    DROP POLICY IF EXISTS "Users can update their organization settings" ON public.organization_settings;
    
    -- Create new policies
    CREATE POLICY "Users can view their organization settings"
    ON public.organization_settings FOR SELECT
    USING (organization_id = get_user_organization_id());
    
    CREATE POLICY "Users can update their organization settings"
    ON public.organization_settings FOR UPDATE
    USING (organization_id = get_user_organization_id());
    
    CREATE POLICY "Users can insert their organization settings"
    ON public.organization_settings FOR INSERT
    WITH CHECK (organization_id = get_user_organization_id());
END $$;

-- 15. Enable RLS on organization_settings
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;

-- 16. Add comments for documentation
COMMENT ON FUNCTION get_user_organization_id() IS 'Gets the current user organization ID from JWT or profile';
COMMENT ON FUNCTION update_stock_on_invoice_creation() IS 'Updates product stock when invoices are created';
COMMENT ON FUNCTION restore_stock_on_invoice_cancellation() IS 'Restores product stock when invoices are cancelled';
COMMENT ON FUNCTION update_stock_on_credit_note_creation() IS 'Updates product stock when credit notes are created';
COMMENT ON FUNCTION sync_stock_for_existing_invoices() IS 'Manually syncs stock for all existing invoices';
COMMENT ON FUNCTION update_stock_for_single_invoice(UUID) IS 'Updates stock for a single invoice';

-- 17. Log the migration completion
DO $$
BEGIN
    RAISE NOTICE 'Complete stock management system installed successfully';
    RAISE NOTICE '- Fixed authentication issues with get_user_organization_id()';
    RAISE NOTICE '- Automatic stock deduction on invoice creation';
    RAISE NOTICE '- Automatic stock restoration on invoice cancellation';
    RAISE NOTICE '- Automatic stock increase on credit note creation';
    RAISE NOTICE '- Support for tracked and non-tracked items';
    RAISE NOTICE '- Negative stock prevention (configurable)';
    RAISE NOTICE '- Stock movement tracking with audit trail';
    RAISE NOTICE '- Manual sync function for existing invoices';
END $$; 