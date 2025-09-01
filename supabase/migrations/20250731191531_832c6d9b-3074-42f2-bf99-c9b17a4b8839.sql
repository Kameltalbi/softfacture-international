-- Migration pour supprimer TOUTES les factures d'une organisation
-- ATTENTION : Cette action est IRRÉVERSIBLE !

-- Fonction pour supprimer toutes les factures d'une organisation (contourne les triggers de protection)
CREATE OR REPLACE FUNCTION delete_all_organization_invoices(org_id UUID)
RETURNS TEXT AS $$
DECLARE
  invoice_count INTEGER;
  items_count INTEGER;
  payments_count INTEGER;
BEGIN
  -- Vérifier que l'organisation existe
  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = org_id) THEN
    RAISE EXCEPTION 'Organisation non trouvée: %', org_id;
  END IF;
  
  -- Compter les éléments à supprimer
  SELECT COUNT(*) INTO invoice_count FROM public.invoices WHERE organization_id = org_id;
  SELECT COUNT(*) INTO items_count FROM public.invoice_items WHERE organization_id = org_id;
  SELECT COUNT(*) INTO payments_count FROM public.payments WHERE organization_id = org_id;
  
  -- Supprimer d'abord les paiements liés
  DELETE FROM public.payments WHERE organization_id = org_id;
  
  -- Supprimer les articles de factures
  DELETE FROM public.invoice_items WHERE organization_id = org_id;
  
  -- Désactiver temporairement le trigger de protection
  ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;
  
  -- Supprimer toutes les factures
  DELETE FROM public.invoices WHERE organization_id = org_id;
  
  -- Réactiver le trigger
  ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;
  
  -- Nettoyer les séquences de numérotation pour cette organisation
  DELETE FROM public.numbering_sequences 
  WHERE organization_id = org_id AND document_type = 'invoice';
  
  RETURN format('Suppression terminée : %s factures, %s articles, %s paiements supprimés pour l''organisation %s', 
                invoice_count, items_count, payments_count, org_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;