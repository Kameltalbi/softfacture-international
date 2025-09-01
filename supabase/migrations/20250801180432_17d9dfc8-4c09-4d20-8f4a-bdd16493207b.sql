-- Temporarily disable the deletion prevention trigger
ALTER TABLE invoices DISABLE TRIGGER prevent_invoice_deletion_trigger;

-- Delete all invoice-related data
DELETE FROM payments;
DELETE FROM invoice_items;
DELETE FROM invoices;
DELETE FROM numbering_sequences WHERE document_type = 'invoice';

-- Re-enable the trigger
ALTER TABLE invoices ENABLE TRIGGER prevent_invoice_deletion_trigger;