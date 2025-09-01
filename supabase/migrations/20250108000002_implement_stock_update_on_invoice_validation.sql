-- =====================================================
-- IMPLEMENT STOCK UPDATE ON INVOICE VALIDATION
-- Migration: 20250108000002_implement_stock_update_on_invoice_validation.sql
-- =====================================================

-- 1. Add track_stock column to products table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' 
        AND column_name = 'track_stock'
    ) THEN
        ALTER TABLE public.products ADD COLUMN track_stock BOOLEAN DEFAULT false;
    END IF;
END $$;

-- 2. Create function to update stock when invoice is validated
CREATE OR REPLACE FUNCTION public.update_stock_on_invoice_validation()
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
BEGIN
    -- Only process when status changes from 'unpaid' to 'sent' (invoice validation)
    IF OLD.status = 'unpaid' AND NEW.status = 'sent' THEN
        RAISE NOTICE 'Invoice % validated, updating stock levels', NEW.id;
        
        -- Loop through all invoice items
        FOR invoice_item IN 
            SELECT 
                ii.product_id,
                ii.quantity,
                ii.description,
                p.name as product_name,
                p.track_stock
            FROM public.invoice_items ii
            LEFT JOIN public.products p ON p.id = ii.product_id
            WHERE ii.invoice_id = NEW.id
            AND ii.product_id IS NOT NULL
        LOOP
            -- Check if product exists and has stock tracking enabled
            IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
                -- Get current stock
                SELECT stock_quantity INTO current_stock
                FROM public.products
                WHERE id = invoice_item.product_id;
                
                IF current_stock IS NULL THEN
                    current_stock := 0;
                END IF;
                
                -- Calculate new stock (deduct sold quantity)
                new_stock := current_stock - invoice_item.quantity;
                
                -- Prevent negative stock (optional - you can remove this check if you want to allow negative stock)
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
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 3. Create trigger to automatically update stock on invoice validation
DROP TRIGGER IF EXISTS update_stock_on_invoice_validation_trigger ON public.invoices;
CREATE TRIGGER update_stock_on_invoice_validation_trigger
    AFTER UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.update_stock_on_invoice_validation();

-- 4. Create function to restore stock when invoice is cancelled
CREATE OR REPLACE FUNCTION public.restore_stock_on_invoice_cancellation()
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
BEGIN
    -- Only process when status changes to 'cancelled' from a valid status
    IF OLD.status IN ('sent', 'paid') AND NEW.status = 'cancelled' THEN
        RAISE NOTICE 'Invoice % cancelled, restoring stock levels', NEW.id;
        
        -- Loop through all invoice items
        FOR invoice_item IN 
            SELECT 
                ii.product_id,
                ii.quantity,
                ii.description,
                p.name as product_name,
                p.track_stock
            FROM public.invoice_items ii
            LEFT JOIN public.products p ON p.id = ii.product_id
            WHERE ii.invoice_id = NEW.id
            AND ii.product_id IS NOT NULL
        LOOP
            -- Check if product exists and has stock tracking enabled
            IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
                -- Get current stock
                SELECT stock_quantity INTO current_stock
                FROM public.products
                WHERE id = invoice_item.product_id;
                
                IF current_stock IS NULL THEN
                    current_stock := 0;
                END IF;
                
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

-- 5. Create trigger to automatically restore stock on invoice cancellation
DROP TRIGGER IF EXISTS restore_stock_on_invoice_cancellation_trigger ON public.invoices;
CREATE TRIGGER restore_stock_on_invoice_cancellation_trigger
    AFTER UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.restore_stock_on_invoice_cancellation();

-- 6. Create function to manually update stock for existing validated invoices
CREATE OR REPLACE FUNCTION public.sync_stock_for_validated_invoices()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_record RECORD;
    updated_count INTEGER := 0;
    error_count INTEGER := 0;
BEGIN
    -- Process all invoices that are validated but haven't had stock updated
    FOR invoice_record IN 
        SELECT 
            i.id,
            i.invoice_number,
            i.organization_id,
            i.status
        FROM public.invoices i
        WHERE i.status IN ('sent', 'paid')
        AND i.organization_id = get_user_organization_id()
        ORDER BY i.created_at
    LOOP
        BEGIN
            -- Call the stock update function for each invoice
            PERFORM public.update_stock_on_invoice_validation_single(invoice_record.id);
            updated_count := updated_count + 1;
        EXCEPTION WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE WARNING 'Error processing invoice %: %', invoice_record.invoice_number, SQLERRM;
        END;
    END LOOP;
    
    RETURN format('Stock sync completed: %s invoices processed, %s errors', updated_count, error_count);
END;
$function$;

-- 7. Create helper function for single invoice stock update
CREATE OR REPLACE FUNCTION public.update_stock_on_invoice_validation_single(invoice_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
    product_tracks_stock BOOLEAN;
    invoice_record RECORD;
BEGIN
    -- Get invoice details
    SELECT * INTO invoice_record
    FROM public.invoices
    WHERE id = invoice_id
    AND organization_id = get_user_organization_id();
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice not found or access denied';
    END IF;
    
    -- Only process validated invoices
    IF invoice_record.status NOT IN ('sent', 'paid') THEN
        RAISE NOTICE 'Invoice % is not validated (status: %), skipping stock update', 
            invoice_record.invoice_number, invoice_record.status;
        RETURN;
    END IF;
    
    -- Check if stock was already updated for this invoice
    IF EXISTS (
        SELECT 1 FROM public.stock_movements 
        WHERE reference_id = invoice_id 
        AND reference_type = 'invoice'
        AND movement_type = 'out'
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
            p.track_stock
        FROM public.invoice_items ii
        LEFT JOIN public.products p ON p.id = ii.product_id
        WHERE ii.invoice_id = invoice_id
        AND ii.product_id IS NOT NULL
    LOOP
        -- Check if product exists and has stock tracking enabled
        IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
            -- Get current stock
            SELECT stock_quantity INTO current_stock
            FROM public.products
            WHERE id = invoice_item.product_id;
            
            IF current_stock IS NULL THEN
                current_stock := 0;
            END IF;
            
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

-- 8. Add comments for documentation
COMMENT ON FUNCTION update_stock_on_invoice_validation() IS 'Automatically updates product stock when invoices are validated (status changes from unpaid to sent)';
COMMENT ON FUNCTION restore_stock_on_invoice_cancellation() IS 'Automatically restores product stock when invoices are cancelled';
COMMENT ON FUNCTION sync_stock_for_validated_invoices() IS 'Manually syncs stock for all existing validated invoices';
COMMENT ON FUNCTION update_stock_on_invoice_validation_single(UUID) IS 'Updates stock for a single validated invoice';

-- 9. Create RLS policies for stock_movements if they don't exist
DO $$
BEGIN
    -- Policy for users to view their organization's stock movements
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'stock_movements' 
        AND policyname = 'Users can view their organization stock movements'
    ) THEN
        CREATE POLICY "Users can view their organization stock movements"
        ON public.stock_movements FOR SELECT
        USING (organization_id = get_user_organization_id());
    END IF;
    
    -- Policy for system to insert stock movements
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'stock_movements' 
        AND policyname = 'System can insert stock movements'
    ) THEN
        CREATE POLICY "System can insert stock movements"
        ON public.stock_movements FOR INSERT
        WITH CHECK (true);
    END IF;
END $$;

-- 10. Enable RLS on stock_movements if not already enabled
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- 11. Log the migration completion
DO $$
BEGIN
    RAISE NOTICE 'Stock update system installed successfully';
    RAISE NOTICE '- Automatic stock deduction on invoice validation';
    RAISE NOTICE '- Automatic stock restoration on invoice cancellation';
    RAISE NOTICE '- Manual sync function for existing invoices';
    RAISE NOTICE '- Stock movement tracking with audit trail';
END $$; 