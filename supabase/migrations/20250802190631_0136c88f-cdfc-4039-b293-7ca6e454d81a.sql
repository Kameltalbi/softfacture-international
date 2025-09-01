-- Réactiver tous les triggers sur invoices
DO $$
DECLARE 
    r RECORD;
BEGIN
    FOR r IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'invoices' 
        AND trigger_schema = 'public'
    LOOP
        EXECUTE 'ALTER TABLE public.invoices ENABLE TRIGGER ' || quote_ident(r.trigger_name);
    END LOOP;
END $$;