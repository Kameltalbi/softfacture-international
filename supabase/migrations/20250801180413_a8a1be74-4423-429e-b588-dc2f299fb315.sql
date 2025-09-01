-- Delete all invoices and related data from all organizations
DELETE FROM payments;
DELETE FROM invoice_items;
DELETE FROM invoices;
DELETE FROM numbering_sequences WHERE document_type = 'invoice';