-- =====================================================
-- ADD DEBUG HELPER FUNCTIONS
-- Migration: 20250108000004_add_debug_functions.sql
-- =====================================================

-- 1. Add helper function to check if track_stock column exists
CREATE OR REPLACE FUNCTION public.check_track_stock_column()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' 
        AND column_name = 'track_stock'
    ) THEN
        RETURN '✅ track_stock column exists';
    ELSE
        RETURN '❌ track_stock column missing';
    END IF;
END;
$function$;

-- 2. Add function to check trigger status
CREATE OR REPLACE FUNCTION public.check_stock_triggers()
RETURNS TABLE(trigger_name TEXT, status TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        tgname::TEXT as trigger_name,
        CASE 
            WHEN tgname = 'update_stock_on_invoice_validation_trigger' THEN '✅ Exists'
            WHEN tgname = 'restore_stock_on_invoice_cancellation_trigger' THEN '✅ Exists'
            ELSE '❌ Missing'
        END as status
    FROM pg_trigger 
    WHERE tgname IN ('update_stock_on_invoice_validation_trigger', 'restore_stock_on_invoice_cancellation_trigger');
END;
$function$;

-- 3. Add function to check function status
CREATE OR REPLACE FUNCTION public.check_stock_functions()
RETURNS TABLE(function_name TEXT, status TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        proname::TEXT as function_name,
        CASE 
            WHEN proname = 'update_stock_on_invoice_validation' THEN '✅ Exists'
            WHEN proname = 'restore_stock_on_invoice_cancellation' THEN '✅ Exists'
            WHEN proname = 'sync_stock_for_validated_invoices' THEN '✅ Exists'
            WHEN proname = 'update_stock_on_invoice_validation_single' THEN '✅ Exists'
            WHEN proname = 'test_stock_update_for_invoice' THEN '✅ Exists'
            ELSE '❌ Missing'
        END as status
    FROM pg_proc 
    WHERE proname IN (
        'update_stock_on_invoice_validation',
        'restore_stock_on_invoice_cancellation',
        'sync_stock_for_validated_invoices',
        'update_stock_on_invoice_validation_single',
        'test_stock_update_for_invoice'
    );
END;
$function$;

-- 4. Add comprehensive diagnostic function
CREATE OR REPLACE FUNCTION public.run_stock_diagnostics()
RETURNS TABLE(check_type TEXT, result TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    -- Check track_stock column
    RETURN QUERY SELECT 'track_stock_column'::TEXT, public.check_track_stock_column();
    
    -- Check functions
    RETURN QUERY SELECT 'function_' || function_name, status FROM public.check_stock_functions();
    
    -- Check triggers
    RETURN QUERY SELECT 'trigger_' || trigger_name, status FROM public.check_stock_triggers();
    
    -- Check products with stock tracking
    RETURN QUERY SELECT 
        'products_with_stock_tracking'::TEXT,
        format('Total: %s, With tracking: %s, Without tracking: %s',
            COUNT(*),
            COUNT(*) FILTER (WHERE track_stock = true),
            COUNT(*) FILTER (WHERE track_stock = false)
        )
    FROM products;
    
    -- Check invoice items with product_id
    RETURN QUERY SELECT 
        'invoice_items_with_product_id'::TEXT,
        format('Total: %s, With product_id: %s, Without product_id: %s',
            COUNT(*),
            COUNT(product_id),
            COUNT(*) - COUNT(product_id)
        )
    FROM invoice_items;
    
    -- Check stock movements
    RETURN QUERY SELECT 
        'stock_movements_count'::TEXT,
        format('Total movements: %s', COUNT(*))
    FROM stock_movements;
    
    -- Check recent invoices
    RETURN QUERY SELECT 
        'recent_invoices'::TEXT,
        format('Total: %s, Sent: %s, Paid: %s, Unpaid: %s',
            COUNT(*),
            COUNT(*) FILTER (WHERE status = 'sent'),
            COUNT(*) FILTER (WHERE status = 'paid'),
            COUNT(*) FILTER (WHERE status = 'unpaid')
        )
    FROM invoices;
END;
$function$;

-- 5. Add comments for documentation
COMMENT ON FUNCTION check_track_stock_column() IS 'Checks if track_stock column exists in products table';
COMMENT ON FUNCTION check_stock_triggers() IS 'Checks if stock update triggers exist';
COMMENT ON FUNCTION check_stock_functions() IS 'Checks if stock update functions exist';
COMMENT ON FUNCTION run_stock_diagnostics() IS 'Runs comprehensive stock system diagnostics';

-- 6. Log the completion
DO $$
BEGIN
    RAISE NOTICE 'Debug helper functions added successfully';
    RAISE NOTICE '- check_track_stock_column()';
    RAISE NOTICE '- check_stock_triggers()';
    RAISE NOTICE '- check_stock_functions()';
    RAISE NOTICE '- run_stock_diagnostics()';
END $$; 