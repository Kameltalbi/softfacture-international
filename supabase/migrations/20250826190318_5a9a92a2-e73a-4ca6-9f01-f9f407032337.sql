-- Améliorer la fonction pour retourner des détails sur les produits en rupture
CREATE OR REPLACE FUNCTION public.update_stock_for_single_invoice(invoice_id uuid)
 RETURNS void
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
    insufficient_items TEXT[] := '{}';
    error_message TEXT;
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
    
    -- First pass: Check stock availability for all items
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
            
            -- Calculate what new stock would be after deduction
            new_stock := current_stock - invoice_item.quantity;
            
            -- If stock would go negative, add to insufficient items list
            IF new_stock < 0 THEN
                insufficient_items := array_append(
                    insufficient_items, 
                    format('%s unité(s) de "%s" (disponible: %s, demandé: %s)', 
                        ABS(new_stock), 
                        invoice_item.product_name, 
                        current_stock, 
                        invoice_item.quantity::text
                    )
                );
            END IF;
        END IF;
    END LOOP;
    
    -- If there are insufficient items, raise detailed error
    IF array_length(insufficient_items, 1) > 0 THEN
        error_message := 'Stock insuffisant pour payer cette facture. Il manque : ' || chr(10) || 
                        '- ' || array_to_string(insufficient_items, chr(10) || '- ') || chr(10) ||
                        'Veuillez alimenter votre stock avant de marquer cette facture comme payée.';
        RAISE EXCEPTION '%', error_message;
    END IF;
    
    -- Second pass: Actually update the stock (only if we get here without errors)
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
                'Vente facturée',
                format('Facture %s - %s', invoice_record.invoice_number, invoice_item.description),
                auth.uid()
            );
            
            RAISE NOTICE 'Stock updated for product %: % -> % (sold: %)', 
                invoice_item.product_name, current_stock, new_stock, invoice_item.quantity;
        END IF;
    END LOOP;
END;
$function$;