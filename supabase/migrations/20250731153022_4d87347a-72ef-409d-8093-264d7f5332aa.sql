-- Mettre à jour la fonction cancel_invoice pour changer aussi le statut
CREATE OR REPLACE FUNCTION public.cancel_invoice(invoice_id uuid, motif text DEFAULT 'Facture annulée'::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Vérifier que la facture existe et peut être annulée
  IF NOT EXISTS (
    SELECT 1 FROM public.invoices 
    WHERE id = invoice_id 
    AND statut = 'brouillon'
    AND organization_id = get_user_organization_id()
    AND est_annulee = false
  ) THEN
    RAISE EXCEPTION 'Seules les factures en brouillon peuvent être annulées';
  END IF;
  
  -- Marquer la facture comme annulée avec un nouveau statut
  UPDATE public.invoices 
  SET est_annulee = true,
      statut = 'annulee',
      notes = COALESCE(notes || E'\n\n', '') || 'ANNULÉE: ' || motif,
      updated_at = now()
  WHERE id = invoice_id 
  AND organization_id = get_user_organization_id();
END;
$function$;