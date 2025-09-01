-- Create an admin function to sync stock for a specific organization
CREATE OR REPLACE FUNCTION public.admin_sync_stock_for_organization(target_org_id UUID)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    invoice_record RECORD;
    invoice_item RECORD;
    current_stock INTEGER;
    new_stock INTEGER;
    updated_count INTEGER := 0;
    error_count INTEGER := 0;
BEGIN
    FOR invoice_record IN 
        SELECT 
            i.id,
            i.invoice_number,
            i.status,
            i.organization_id
        FROM public.invoices i
        WHERE i.status IN ('sent', 'paid')
        AND i.organization_id = target_org_id
        AND NOT EXISTS (
            SELECT 1 FROM public.stock_movements 
            WHERE reference_id = i.id 
            AND reference_type = 'invoice'
        )
        ORDER BY i.created_at
    LOOP
        BEGIN
            -- Loop through all invoice items for this invoice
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
                WHERE ii.invoice_id = invoice_record.id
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
                        invoice_record.id,
                        'Vente facturée (sync)',
                        format('Facture %s - %s', invoice_record.invoice_number, invoice_item.description),
                        NULL  -- No user context in admin function
                    );
                    
                    RAISE NOTICE 'Stock updated for product %: % -> % (sold: %)', 
                        invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
                END IF;
            END LOOP;
            
            updated_count := updated_count + 1;
        EXCEPTION WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE WARNING 'Error processing invoice %: %', invoice_record.invoice_number, SQLERRM;
        END;
    END LOOP;
    
    RETURN format('Stock sync completed for organization %: %s invoices processed, %s errors', target_org_id, updated_count, error_count);
END;
$$;

-- Now run the synchronization for the specific organization
SELECT public.admin_sync_stock_for_organization('f942da5b-6ff3-498c-b1f2-29573fc50e54');