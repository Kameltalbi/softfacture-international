-- Fix the handle_invoice_operations function to use 'status' instead of 'statut'
CREATE OR REPLACE FUNCTION public.handle_invoice_operations()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- Pour les insertions: forcer status unpaid et générer numéro
  IF TG_OP = 'INSERT' THEN
    -- TOUJOURS forcer le status à 'unpaid' 
    NEW.status = 'unpaid';
    
    -- Générer numéro si nécessaire
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
      NEW.invoice_number := public.generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    -- Assurer une date
    IF NEW.date IS NULL THEN
      NEW.date := CURRENT_DATE;
    END IF;
    
    RAISE NOTICE 'Facture créée: status=%, numéro=%', NEW.status, NEW.invoice_number;
  END IF;
  
  RETURN NEW;
END;
$function$;