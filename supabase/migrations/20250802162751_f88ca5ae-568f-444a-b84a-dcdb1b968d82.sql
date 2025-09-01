-- Delete all invoices for all organizations
DELETE FROM invoice_items;
DELETE FROM invoices;

-- Reset numbering sequences for all organizations
DELETE FROM numbering_sequences WHERE document_type = 'invoice';

-- Reset document numberings for all organizations to start from 1
UPDATE document_numberings 
SET next_number = 1 
WHERE document_type = 'invoice';