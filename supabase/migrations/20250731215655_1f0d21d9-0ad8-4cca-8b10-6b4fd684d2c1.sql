-- Vérifier les contraintes actuelles sur credit_notes
SELECT con.conname, con.consrc 
FROM pg_constraint con
INNER JOIN pg_class rel ON rel.oid = con.conrelid
INNER JOIN pg_namespace nsp ON nsp.oid = connamespace
WHERE nsp.nspname = 'public'
AND rel.relname = 'credit_notes'
AND con.contype = 'c';