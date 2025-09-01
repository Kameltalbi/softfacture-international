-- Supprimer les items des factures d'abord (contraintes de clés étrangères)
DELETE FROM invoice_items 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Supprimer les factures de cette organisation
DELETE FROM invoices 
WHERE organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';