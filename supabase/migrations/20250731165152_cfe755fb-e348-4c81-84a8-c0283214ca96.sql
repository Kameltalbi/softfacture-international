-- Nettoyer définitivement toutes les factures brouillon qui ont encore un numéro
UPDATE public.invoices 
SET 
    invoice_number = NULL,
    date = NULL,
    updated_at = now()
WHERE statut = 'brouillon' 
    AND (invoice_number IS NOT NULL OR date IS NOT NULL);

-- Vérifier qu'aucune facture brouillon n'a de numéro
SELECT COUNT(*) as factures_brouillon_avec_numero
FROM public.invoices 
WHERE statut = 'brouillon' 
    AND invoice_number IS NOT NULL;