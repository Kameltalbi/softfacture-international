-- Corriger les factures qui ont est_annulee = true mais statut != 'annulee'
UPDATE public.invoices 
SET statut = 'annulee' 
WHERE est_annulee = true AND statut != 'annulee';