-- Supprimer toutes les factures pour toutes les organisations (si vous êtes certain)
-- ou spécifier l'UUID de votre organisation

-- D'abord, voir quelles organisations ont des factures
SELECT DISTINCT 
  o.id,
  o.name,
  COUNT(i.id) as nb_factures
FROM public.organizations o
LEFT JOIN public.invoices i ON i.organization_id = o.id
GROUP BY o.id, o.name
HAVING COUNT(i.id) > 0;

-- Si vous voulez supprimer TOUTES les factures de TOUTES les organisations :
-- (Décommentez les lignes suivantes SEULEMENT si vous êtes certain)

/*
-- Supprimer tous les paiements
DELETE FROM public.payments;

-- Supprimer tous les articles de factures  
DELETE FROM public.invoice_items;

-- Désactiver le trigger de protection
ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Supprimer toutes les factures
DELETE FROM public.invoices;

-- Réactiver le trigger
ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Nettoyer toutes les séquences de factures
DELETE FROM public.numbering_sequences WHERE document_type = 'invoice';
*/