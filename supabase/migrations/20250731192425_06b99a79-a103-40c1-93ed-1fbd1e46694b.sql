-- Supprimer toutes les factures de l'organisation "MDA distribution" (1 facture)
-- UUID: f942da5b-6ff3-498c-b1f2-29573fc50e54

SELECT delete_all_organization_invoices('f942da5b-6ff3-498c-b1f2-29573fc50e54'::uuid);