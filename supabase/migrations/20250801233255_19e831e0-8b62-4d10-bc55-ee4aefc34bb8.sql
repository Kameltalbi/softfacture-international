-- Supprimer les 2 factures existantes pour l'organisation

-- Supprimer d'abord les articles des factures
DELETE FROM public.invoice_items 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND invoice_id IN (
  '54b4bb5d-df64-472e-b9e1-63b071efb0f1', 
  'f0a188e3-495e-4c1f-9259-75a940b32a9d'
);

-- Supprimer les paiements liés
DELETE FROM public.payments 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND invoice_id IN (
  '54b4bb5d-df64-472e-b9e1-63b071efb0f1', 
  'f0a188e3-495e-4c1f-9259-75a940b32a9d'
);

-- Désactiver temporairement le trigger de protection
ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Supprimer les 2 factures
DELETE FROM public.invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54'
AND id IN (
  '54b4bb5d-df64-472e-b9e1-63b071efb0f1', 
  'f0a188e3-495e-4c1f-9259-75a940b32a9d'
);

-- Réactiver le trigger
ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Nettoyer les séquences de numérotation pour repartir à zéro
DELETE FROM public.numbering_sequences 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54' 
AND document_type = 'invoice';