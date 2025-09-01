-- Désactiver temporairement le trigger de protection
DROP TRIGGER IF EXISTS prevent_invoice_deletion_trigger ON invoices;

-- Supprimer les items des factures d'abord
DELETE FROM invoice_items 
WHERE invoice_id IN ('c00ae1fe-5cbd-459d-b042-39c1eb823adf', 'f5c9642a-0743-4c2f-86c9-9843678b5f8c');

-- Supprimer les factures
DELETE FROM invoices 
WHERE id IN ('c00ae1fe-5cbd-459d-b042-39c1eb823adf', 'f5c9642a-0743-4c2f-86c9-9843678b5f8c')
AND organization_id = 'f942da5b-6ff3-498c-b1f2-29573fc50e54';

-- Remettre le trigger de protection
CREATE TRIGGER prevent_invoice_deletion_trigger
    BEFORE DELETE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION prevent_invoice_deletion();