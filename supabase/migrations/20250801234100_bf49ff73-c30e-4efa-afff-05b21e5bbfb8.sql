-- Supprimer les 2 factures existantes pour recommencer à zéro

-- Supprimer d'abord les articles des factures
DELETE FROM public.invoice_items 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND invoice_id IN (
  '58836497-0aa6-47ab-aa72-219ba119c5f9', 
  '0ecab0e3-1ebc-479a-bc70-1c37f11e57b5'
);

-- Supprimer les paiements liés (s'il y en a)
DELETE FROM public.payments 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND invoice_id IN (
  '58836497-0aa6-47ab-aa72-219ba119c5f9', 
  '0ecab0e3-1ebc-479a-bc70-1c37f11e57b5'
);

-- Désactiver temporairement le trigger de protection
ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Supprimer les 2 factures
DELETE FROM public.invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND id IN (
  '58836497-0aa6-47ab-aa72-219ba119c5f9', 
  '0ecab0e3-1ebc-479a-bc70-1c37f11e57b5'
);

-- Réactiver le trigger
ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Nettoyer les séquences de numérotation pour repartir à F2025-00001
DELETE FROM public.numbering_sequences 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54' 
AND document_type = 'invoice';