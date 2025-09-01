-- Get current user's organization and delete all invoices
DO $$
DECLARE
  org_id UUID;
  invoice_count INTEGER;
  items_count INTEGER;
  payments_count INTEGER;
BEGIN
  -- Get organization ID for current user
  SELECT p.organization_id INTO org_id 
  FROM profiles p 
  WHERE p.user_id = auth.uid() 
  LIMIT 1;
  
  IF org_id IS NULL THEN
    RAISE EXCEPTION 'No organization found for current user';
  END IF;
  
  -- Count items to be deleted
  SELECT COUNT(*) INTO invoice_count FROM invoices WHERE organization_id = org_id;
  SELECT COUNT(*) INTO items_count FROM invoice_items WHERE organization_id = org_id;
  SELECT COUNT(*) INTO payments_count FROM payments WHERE organization_id = org_id;
  
  -- Delete payments first
  DELETE FROM payments WHERE organization_id = org_id;
  
  -- Delete invoice items
  DELETE FROM invoice_items WHERE organization_id = org_id;
  
  -- Delete invoices
  DELETE FROM invoices WHERE organization_id = org_id;
  
  -- Reset numbering sequences
  DELETE FROM numbering_sequences WHERE organization_id = org_id AND document_type = 'invoice';
  
  RAISE NOTICE 'Successfully deleted % invoices, % items, and % payments for organization %', 
    invoice_count, items_count, payments_count, org_id;
END $$;