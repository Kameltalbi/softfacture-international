-- Modifier la fonction pour permettre la suppression des factures en brouillon
CREATE OR REPLACE FUNCTION public.prevent_invoice_deletion()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- Permettre la suppression uniquement pour les factures en brouillon
  IF OLD.statut != 'brouillon' THEN
    RAISE EXCEPTION 'Seules les factures en brouillon peuvent être supprimées. Utilisez l''annulation pour les autres statuts ou créez un avoir pour les factures validées.';
  END IF;
  
  RETURN OLD;
END;
$function$;