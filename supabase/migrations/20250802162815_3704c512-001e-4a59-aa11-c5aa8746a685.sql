-- Temporarily disable the trigger that prevents invoice deletion
DROP TRIGGER IF EXISTS prevent_invoice_deletion_trigger ON invoices;

-- Delete all invoice items first (due to foreign key constraints)
DELETE FROM invoice_items;

-- Delete all invoices
DELETE FROM invoices;

-- Reset numbering sequences for all organizations
DELETE FROM numbering_sequences WHERE document_type = 'invoice';

-- Reset document numberings for all organizations to start from 1
UPDATE document_numberings 
SET next_number = 1 
WHERE document_type = 'invoice';

-- Re-enable the trigger
CREATE TRIGGER prevent_invoice_deletion_trigger
  BEFORE DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION prevent_invoice_deletion();