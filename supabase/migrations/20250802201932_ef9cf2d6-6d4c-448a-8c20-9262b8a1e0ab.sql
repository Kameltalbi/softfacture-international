-- Désactiver temporairement le trigger de protection des dates
DROP TRIGGER IF EXISTS prevent_invoice_date_modification ON invoices;

-- Corriger la date de la facture F2025-0003
UPDATE invoices SET date = '2025-01-10' WHERE invoice_number = 'F2025-0003';

-- Remettre le trigger de protection
CREATE TRIGGER prevent_invoice_date_modification
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION prevent_invoice_date_modification();