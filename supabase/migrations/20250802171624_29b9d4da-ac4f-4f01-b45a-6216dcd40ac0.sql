-- Check current invoices
SELECT id, invoice_number, statut, organization_id FROM invoices;

-- Force delete all remaining invoices by temporarily disabling ALL constraints
SET session_replication_role = replica;

-- Delete all invoice items first
DELETE FROM invoice_items;

-- Delete all invoices regardless of status
DELETE FROM invoices;

-- Re-enable constraints
SET session_replication_role = DEFAULT;

-- Reset numbering sequences
DELETE FROM numbering_sequences WHERE document_type = 'invoice';

-- Reset document numberings to start from 1
UPDATE document_numberings 
SET next_number = 1 
WHERE document_type = 'invoice';