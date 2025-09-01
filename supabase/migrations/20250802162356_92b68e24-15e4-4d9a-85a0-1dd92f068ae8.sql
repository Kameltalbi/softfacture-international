-- Delete all invoices and invoice items for the current user's organization
DELETE FROM invoice_items WHERE organization_id = (
  SELECT organization_id FROM profiles WHERE user_id = auth.uid() LIMIT 1
);

DELETE FROM invoices WHERE organization_id = (
  SELECT organization_id FROM profiles WHERE user_id = auth.uid() LIMIT 1
);

-- Reset the numbering sequence for invoices
DELETE FROM numbering_sequences 
WHERE organization_id = (SELECT organization_id FROM profiles WHERE user_id = auth.uid() LIMIT 1)
AND document_type = 'invoice';