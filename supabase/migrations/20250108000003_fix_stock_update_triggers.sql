-- =====================================================
-- FIX STOCK UPDATE TRIGGERS
-- Migration: 20250108000003_fix_stock_update_triggers.sql
-- =====================================================

-- 1. Drop existing triggers to recreate them
DROP TRIGGER IF EXISTS update_stock_on_invoice_validation_trigger ON public.invoices;
DROP TRIGGER IF EXISTS restore_stock_on_invoice_cancellation_trigger ON public.invoices;

-- 2. Drop existing functions to recreate them
DROP FUNCTION IF EXISTS public.update_stock_on_invoice_validation() CASCADE;
DROP FUNCTION IF EXISTS public.restore_stock_on_invoice_cancellation() CASCADE;

-- 3. Create a simpler, more robust stock update function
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
    debug_info TEXT;
BEGIN
    -- Debug logging
    debug_info := format('Trigger fired: OLD.status=%s, NEW.status=%s', OLD.status, NEW.status);
    RAISE NOTICE '%', debug_info;
    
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
                p.track_stock,
                p.stock_quantity as current_stock_qty
            FROM public.invoice_items ii
            LEFT JOIN public.products p ON p.id = ii.product_id
            WHERE ii.invoice_id = NEW.id
            AND ii.product_id IS NOT NULL
        LOOP
            RAISE NOTICE 'Processing item: product_id=%, quantity=%, track_stock=%', 
                invoice_item.product_id, invoice_item.quantity, invoice_item.track_stock;
            
            -- Check if product exists and has stock tracking enabled
            IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
                -- Get current stock
                current_stock := COALESCE(invoice_item.current_stock_qty, 0);
                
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
                    COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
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
    ELSE
        RAISE NOTICE 'Status change not from unpaid to sent, skipping stock update';
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 4. Create a simpler stock restoration function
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
                p.track_stock,
                p.stock_quantity as current_stock_qty
            FROM public.invoice_items ii
            LEFT JOIN public.products p ON p.id = ii.product_id
            WHERE ii.invoice_id = NEW.id
            AND ii.product_id IS NOT NULL
        LOOP
            -- Check if product exists and has stock tracking enabled
            IF invoice_item.product_id IS NOT NULL AND invoice_item.track_stock = true THEN
                -- Get current stock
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
                    COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
                );
                
                RAISE NOTICE 'Stock restored for product %: % -> % (restored: %)', 
                    invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
            END IF;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- 5. Create triggers with proper timing
CREATE TRIGGER update_stock_on_invoice_validation_trigger
    AFTER UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.update_stock_on_invoice_validation();

CREATE TRIGGER restore_stock_on_invoice_cancellation_trigger
    AFTER UPDATE ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.restore_stock_on_invoice_cancellation();

-- 6. Add a test function to manually trigger stock update for debugging
CREATE OR REPLACE FUNCTION public.test_stock_update_for_invoice(invoice_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    invoice_record RECORD;
    result TEXT;
BEGIN
    -- Get invoice details
    SELECT * INTO invoice_record
    FROM public.invoices
    WHERE id = invoice_id;
    
    IF NOT FOUND THEN
        RETURN 'Invoice not found';
    END IF;
    
    result := format('Testing stock update for invoice %s (status: %s)', 
        invoice_record.invoice_number, invoice_record.status);
    
    -- Manually call the stock update function
    IF invoice_record.status = 'sent' THEN
        -- Simulate the trigger by calling the function directly
        PERFORM public.update_stock_on_invoice_validation_single(invoice_id);
        result := result || ' - Stock update function called';
    ELSE
        result := result || ' - Invoice not in sent status, skipping';
    END IF;
    
    RETURN result;
END;
$function$;

-- 7. Log the fix completion
DO $$
BEGIN
    RAISE NOTICE 'Stock update triggers fixed and recreated';
    RAISE NOTICE '- Enhanced debugging and logging';
    RAISE NOTICE '- Simplified trigger logic';
    RAISE NOTICE '- Added test function for manual debugging';
    RAISE NOTICE '- Proper error handling for auth.uid()';
END $$; 