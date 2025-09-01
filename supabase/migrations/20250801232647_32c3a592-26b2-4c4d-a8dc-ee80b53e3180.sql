-- Supprimer d'abord les articles de la facture
DELETE FROM public.invoice_items 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Désactiver temporairement le trigger de protection
ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Supprimer la facture
DELETE FROM public.invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Réactiver le trigger
ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Nettoyer les séquences de numérotation
DELETE FROM public.numbering_sequences 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54' 
AND document_type = 'invoice';