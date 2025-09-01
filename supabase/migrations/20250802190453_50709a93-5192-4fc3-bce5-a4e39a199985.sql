-- Test de création d'une facture simple pour voir quel trigger pose problème
-- D'abord, désactiver temporairement tous les triggers sauf les essentiels
DO $$
DECLARE 
    r RECORD;
BEGIN
    -- Désactiver temporairement tous les triggers sur invoices sauf ceux nécessaires
    FOR r IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'invoices' 
        AND trigger_schema = 'public'
        AND trigger_name NOT IN ('handle_invoice_creation_trigger')
    LOOP
        EXECUTE 'ALTER TABLE public.invoices DISABLE TRIGGER ' || quote_ident(r.trigger_name);
    END LOOP;
END $$;

-- Test d'insertion simple
-- (Cette ligne sera commentée pour ne pas créer de données de test)
-- INSERT INTO public.invoices (organization_id, client_id, statut, total_amount) 
-- VALUES ('f942da5b-6ff3-498c-b1f2-29573fc50e54', '0172d14c-b3ee-461f-b2cc-d66c034b5884', 'unpaid', 100);

-- Réactiver tous les triggers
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