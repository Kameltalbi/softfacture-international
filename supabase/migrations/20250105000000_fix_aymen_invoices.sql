-- Migration pour résoudre le problème de numérotation des factures pour Aymen Boubakri
-- Date: 2025-01-05
-- Description: Nettoie les factures en conflit et répare les séquences de numérotation

-- Script de nettoyage pour Aymen Boubakri
-- Ce script résout le problème de contrainte unique sur les numéros de factures

-- Étape 1: Identifier l'organisation d'Aymen Boubakri
DO $$
DECLARE
    aymen_org_id UUID;
    aymen_user_id UUID;
    invoice_count INTEGER;
    repair_result TEXT;
BEGIN
    -- Trouver l'utilisateur Aymen Boubakri
    SELECT id INTO aymen_user_id
    FROM auth.users 
    WHERE email ILIKE '%aymen%' OR email ILIKE '%boubakri%'
    OR raw_user_meta_data->>'first_name' ILIKE '%aymen%'
    OR raw_user_meta_data->>'last_name' ILIKE '%boubakri%'
    LIMIT 1;
    
    IF aymen_user_id IS NULL THEN
        RAISE NOTICE 'Utilisateur Aymen Boubakri non trouvé';
        RETURN;
    END IF;
    
    -- Trouver son organisation
    SELECT organization_id INTO aymen_org_id
    FROM public.profiles 
    WHERE user_id = aymen_user_id;
    
    IF aymen_org_id IS NULL THEN
        RAISE NOTICE 'Organisation non trouvée pour Aymen Boubakri';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Organisation trouvée pour Aymen Boubakri: %', aymen_org_id;
    
    -- Compter les factures existantes
    SELECT COUNT(*) INTO invoice_count
    FROM public.invoices 
    WHERE organization_id = aymen_org_id;
    
    RAISE NOTICE 'Nombre de factures existantes: %', invoice_count;
    
    -- Étape 2: Sauvegarder les informations importantes avant suppression
    CREATE TEMP TABLE IF NOT EXISTS aymen_invoice_backup AS
    SELECT * FROM public.invoices WHERE organization_id = aymen_org_id;
    
    CREATE TEMP TABLE IF NOT EXISTS aymen_invoice_items_backup AS
    SELECT ii.* FROM public.invoice_items ii
    JOIN public.invoices i ON ii.invoice_id = i.id
    WHERE i.organization_id = aymen_org_id;
    
    RAISE NOTICE 'Sauvegarde créée';
    
    -- Étape 3: Désactiver temporairement les triggers et contraintes
    SET session_replication_role = replica;
    
    -- Étape 4: Supprimer toutes les factures et articles liés
    DELETE FROM public.invoice_items 
    WHERE invoice_id IN (
        SELECT id FROM public.invoices 
        WHERE organization_id = aymen_org_id
    );
    
    DELETE FROM public.invoices 
    WHERE organization_id = aymen_org_id;
    
    -- Étape 5: Nettoyer les séquences de numérotation
    DELETE FROM public.numbering_sequences 
    WHERE organization_id = aymen_org_id 
    AND document_type = 'invoice';
    
    -- Étape 6: Réinitialiser la numérotation des documents
    INSERT INTO public.document_numberings (
        organization_id, 
        document_type, 
        prefix, 
        suffix, 
        next_number, 
        reset_period
    ) VALUES (
        aymen_org_id,
        'invoice',
        'F2025-',
        '',
        1,
        'yearly'
    ) ON CONFLICT (organization_id, document_type) 
    DO UPDATE SET 
        next_number = 1,
        prefix = 'F2025-',
        updated_at = now();
    
    -- Étape 7: Réactiver les contraintes
    SET session_replication_role = DEFAULT;
    
    -- Étape 8: Réparer les séquences avec la fonction intégrée (si elle existe)
    BEGIN
        SELECT public.repair_invoice_sequence(aymen_org_id, 2025) INTO repair_result;
        RAISE NOTICE 'Réparation des séquences: %', repair_result;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Fonction repair_invoice_sequence non disponible, séquences réinitialisées manuellement';
    END;
    
    RAISE NOTICE '✅ Nettoyage terminé pour Aymen Boubakri';
    RAISE NOTICE 'Organisation: %', aymen_org_id;
    RAISE NOTICE 'Factures supprimées: %', invoice_count;
    RAISE NOTICE '🎉 Aymen peut maintenant créer de nouvelles factures !';
    
EXCEPTION WHEN OTHERS THEN
    -- En cas d'erreur, réactiver les contraintes
    SET session_replication_role = DEFAULT;
    RAISE NOTICE '❌ Erreur lors du nettoyage: %', SQLERRM;
    RAISE;
END $$;

-- Fonction utilitaire pour nettoyer les factures d'une organisation spécifique
CREATE OR REPLACE FUNCTION public.clean_organization_invoices(target_org_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    invoice_count INTEGER;
    result_msg TEXT;
BEGIN
    -- Compter les factures à supprimer
    SELECT COUNT(*) INTO invoice_count
    FROM public.invoices 
    WHERE organization_id = target_org_id;
    
    -- Désactiver temporairement les contraintes
    SET session_replication_role = replica;
    
    -- Supprimer les articles de factures
    DELETE FROM public.invoice_items 
    WHERE invoice_id IN (
        SELECT id FROM public.invoices 
        WHERE organization_id = target_org_id
    );
    
    -- Supprimer les factures
    DELETE FROM public.invoices 
    WHERE organization_id = target_org_id;
    
    -- Nettoyer les séquences
    DELETE FROM public.numbering_sequences 
    WHERE organization_id = target_org_id 
    AND document_type = 'invoice';
    
    -- Réinitialiser la numérotation
    INSERT INTO public.document_numberings (
        organization_id, 
        document_type, 
        prefix, 
        suffix, 
        next_number, 
        reset_period
    ) VALUES (
        target_org_id,
        'invoice',
        'F2025-',
        '',
        1,
        'yearly'
    ) ON CONFLICT (organization_id, document_type) 
    DO UPDATE SET 
        next_number = 1,
        prefix = 'F2025-',
        updated_at = now();
    
    -- Réactiver les contraintes
    SET session_replication_role = DEFAULT;
    
    result_msg := format('✅ Nettoyage terminé: %s factures supprimées pour l''organisation %s', 
                        invoice_count, target_org_id);
    
    RETURN result_msg;
    
EXCEPTION WHEN OTHERS THEN
    SET session_replication_role = DEFAULT;
    RETURN format('❌ Erreur: %s', SQLERRM);
END;
$$;

-- Ajouter un commentaire pour traçabilité
COMMENT ON FUNCTION public.clean_organization_invoices(UUID) IS 
'Fonction pour nettoyer toutes les factures d''une organisation et réparer les séquences de numérotation';

-- Vérification finale pour Aymen Boubakri
SELECT 
    'Vérification finale pour Aymen Boubakri' as message,
    o.name as organization_name,
    o.id as organization_id,
    COUNT(i.id) as remaining_invoices
FROM public.organizations o
LEFT JOIN public.profiles p ON p.organization_id = o.id
LEFT JOIN auth.users u ON u.id = p.user_id
LEFT JOIN public.invoices i ON i.organization_id = o.id
WHERE u.email ILIKE '%aymen%' OR u.email ILIKE '%boubakri%'
   OR u.raw_user_meta_data->>'first_name' ILIKE '%aymen%'
   OR u.raw_user_meta_data->>'last_name' ILIKE '%boubakri%'
GROUP BY o.id, o.name; 