-- Annuler les 2 factures d'abord
SELECT cancel_invoice('c00ae1fe-5cbd-459d-b042-39c1eb823adf'::uuid, 'Suppression demandée par l''utilisateur');
SELECT cancel_invoice('f5c9642a-0743-4c2f-86c9-9843678b5f8c'::uuid, 'Suppression demandée par l''utilisateur');

-- Maintenant supprimer les items des factures annulées
DELETE FROM invoice_items 
WHERE invoice_id IN ('c00ae1fe-5cbd-459d-b042-39c1eb823adf', 'f5c9642a-0743-4c2f-86c9-9843678b5f8c');

-- Supprimer les factures annulées
DELETE FROM invoices 
WHERE id IN ('c00ae1fe-5cbd-459d-b042-39c1eb823adf', 'f5c9642a-0743-4c2f-86c9-9843678b5f8c')
AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';