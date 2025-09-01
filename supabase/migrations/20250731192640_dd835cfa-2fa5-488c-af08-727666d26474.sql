-- Vérifier les triggers existants sur la table invoices
SELECT 
  trigger_name, 
  event_manipulation, 
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'invoices'
ORDER BY trigger_name;