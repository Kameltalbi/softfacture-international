-- Recreate the stock synchronization function with proper dependencies
CREATE OR REPLACE FUNCTION public.sync_stock_for_existing_invoices()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    invoice_record RECORD;
    updated_count INTEGER := 0;
    error_count INTEGER := 0;
    org_id UUID;
BEGIN
    -- Get the organization ID directly from auth context
    SELECT organization_id INTO org_id
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    LIMIT 1;
    
    IF org_id IS NULL THEN
        RAISE EXCEPTION 'Could not determine user organization';
    END IF;
    
    FOR invoice_record IN 
        SELECT 
            i.id,
            i.invoice_number,
            i.status
        FROM public.invoices i
        WHERE i.status IN ('sent', 'paid')
        AND i.organization_id = org_id
        AND NOT EXISTS (
            SELECT 1 FROM public.stock_movements 
            WHERE reference_id = i.id 
            AND reference_type = 'invoice'
        )
        ORDER BY i.created_at
    LOOP
        BEGIN
            -- Process each invoice to update stock
            PERFORM update_stock_for_single_invoice(invoice_record.id);
            updated_count := updated_count + 1;
        EXCEPTION WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE WARNING 'Error processing invoice %: %', invoice_record.invoice_number, SQLERRM;
        END;
    END LOOP;
    
    RETURN format('Stock sync completed: %s invoices processed, %s errors', updated_count, error_count);
END;
$$;