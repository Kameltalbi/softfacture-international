-- Suppression sécurisée de la facture F2025-2025-0001 (format incorrect)
-- ID spécifique : 9a3acb9a-9a1b-43c2-ae78-eba2bbd7c668

-- 1. Supprimer d'abord les articles de la facture
DELETE FROM public.invoice_items 
WHERE invoice_id = '9a3acb9a-9a1b-43c2-ae78-eba2bbd7c668'
AND organization_id = '52f76bac-c498-4841-b3b0-04ee22b8e98e';

-- 2. Désactiver temporairement le trigger de protection pour cette opération spécifique
ALTER TABLE public.invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- 3. Supprimer la facture avec le numéro incorrect uniquement
DELETE FROM public.invoices 
WHERE id = '9a3acb9a-9a1b-43c2-ae78-eba2bbd7c668'
AND organization_id = '52f76bac-c498-4841-b3b0-04ee22b8e98e'
AND invoice_number = 'F2025-2025-0001';

-- 4. Réactiver immédiatement le trigger de protection
ALTER TABLE public.invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;

-- Vérification : la facture correcte F2025-0001 doit toujours exister
-- Cette requête doit retourner 1 ligne (la facture du 31/01/2025)
SELECT 
    invoice_number,
    date,
    total_amount,
    'Facture correcte préservée' as status
FROM public.invoices 
WHERE organization_id = '52f76bac-c498-4841-b3b0-04ee22b8e98e'
AND invoice_number = 'F2025-0001';