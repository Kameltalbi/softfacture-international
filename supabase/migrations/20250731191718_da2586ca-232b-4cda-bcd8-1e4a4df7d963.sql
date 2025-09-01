-- Supprimer toutes les factures de l'organisation "ABC SARL" (293 factures)
-- UUID: e93015be-cfc6-4a1d-9b6b-06e9bc554bb5

SELECT delete_all_organization_invoices('e93015be-cfc6-4a1d-9b6b-06e9bc554bb5'::uuid);