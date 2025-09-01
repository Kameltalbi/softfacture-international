-- Test direct d'insertion avec le statut 'unpaid'
-- Ceci va nous dire si le problème vient des triggers ou d'ailleurs

-- Créer une facture de test directement en base
DO $$
DECLARE 
    test_invoice_id UUID;
    test_client_id UUID;
    test_org_id UUID;
BEGIN
    -- Récupérer un client et une organisation existants pour le test
    SELECT id INTO test_client_id FROM public.clients LIMIT 1;
    SELECT id INTO test_org_id FROM public.organizations LIMIT 1;
    
    -- Si on a trouvé un client et une organisation
    IF test_client_id IS NOT NULL AND test_org_id IS NOT NULL THEN
        -- Essayer d'insérer une facture avec le statut 'unpaid'
        INSERT INTO public.invoices (
            organization_id,
            client_id,
            statut,
            subtotal,
            tax_amount,
            total_amount,
            date
        ) VALUES (
            test_org_id,
            test_client_id,
            'unpaid',
            100,
            19,
            119,
            CURRENT_DATE
        ) RETURNING id INTO test_invoice_id;
        
        RAISE NOTICE 'Test réussi: Facture créée avec ID %', test_invoice_id;
        
        -- Supprimer la facture de test
        DELETE FROM public.invoices WHERE id = test_invoice_id;
        RAISE NOTICE 'Facture de test supprimée';
    ELSE
        RAISE NOTICE 'Impossible de faire le test: pas de client ou organisation trouvés';
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Erreur lors du test: %', SQLERRM;
END $$;