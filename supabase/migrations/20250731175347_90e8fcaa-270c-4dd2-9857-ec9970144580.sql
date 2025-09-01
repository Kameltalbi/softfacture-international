-- Corriger la fonction generate_invoice_number_transaction pour éviter l'erreur FOR UPDATE avec COUNT()
CREATE OR REPLACE FUNCTION public.generate_invoice_number_transaction(org_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    current_year INTEGER;
    next_number INTEGER;
    formatted_number TEXT;
    max_existing_number INTEGER;
BEGIN
    current_year := EXTRACT(year FROM CURRENT_DATE);
    
    -- Trouver le plus grand numéro existant pour cette année
    -- en extrayant la partie numérique du numéro de facture
    SELECT COALESCE(
        MAX(
            CASE 
                WHEN invoice_number ~ '^F[0-9]{4}-[0-9]{5}$' 
                THEN CAST(SUBSTRING(invoice_number FROM '[0-9]{5}$') AS INTEGER)
                ELSE 0 
            END
        ), 
        0
    ) INTO max_existing_number
    FROM public.invoices 
    WHERE organization_id = org_id
    AND EXTRACT(year FROM COALESCE(date, created_at)) = current_year
    AND statut != 'brouillon'
    AND invoice_number IS NOT NULL;
    
    -- Le prochain numéro sera le maximum + 1
    next_number := max_existing_number + 1;
    
    -- Générer le numéro formaté selon le standard recommandé
    formatted_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
    
    -- Vérifier qu'aucune facture n'a déjà ce numéro (sécurité supplémentaire)
    WHILE EXISTS (
        SELECT 1 FROM public.invoices 
        WHERE invoice_number = formatted_number 
        AND organization_id = org_id
    ) LOOP
        next_number := next_number + 1;
        formatted_number := 'F' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
    END LOOP;
    
    RETURN formatted_number;
END;
$function$