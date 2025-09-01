-- Fix the cancel_invoice function to use the correct column name
CREATE OR REPLACE FUNCTION public.cancel_invoice(invoice_id uuid, motif text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- Vérifier que la facture existe et peut être annulée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND status = 'unpaid'  -- Utiliser 'status' au lieu de 'statut'
    AND organization_id = public.get_user_organization_id()
    AND (est_annulee = false OR est_annulee IS NULL)
  ) THEN
    RAISE EXCEPTION 'Seules les factures non payées peuvent être annulées';
  END IF;
  
  -- Marquer la facture comme annulée
  UPDATE public.invoices 
  SET est_annulee = true,
      status = 'cancelled',  -- Utiliser 'status' au lieu de 'statut'
      notes = COALESCE(notes || E'\n\n', '') || 'ANNULÉE: ' || COALESCE(motif, 'Raison non spécifiée'),
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = public.get_user_organization_id();
END;
$function$;