-- Fix the simple_invoice_creation function to use 'status' instead of 'statut'
CREATE OR REPLACE FUNCTION public.simple_invoice_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    -- Assurer que le status est 'unpaid' par défaut
    IF NEW.status IS NULL THEN
        NEW.status = 'unpaid';
    END IF;
    
    -- Assurer qu'une date est définie
    IF NEW.date IS NULL THEN
        NEW.date = CURRENT_DATE;
    END IF;
    
    -- Générer le numéro de facture seulement si pas déjà défini
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number = public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    RETURN NEW;
END;
$function$;