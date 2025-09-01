-- Create a function to sync stock for all organizations automatically
CREATE OR REPLACE FUNCTION public.admin_sync_stock_for_all_organizations()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    org_record RECORD;
    sync_result TEXT;
    total_organizations INTEGER := 0;
    successful_syncs INTEGER := 0;
    failed_syncs INTEGER := 0;
    all_results TEXT := '';
BEGIN
    FOR org_record IN 
        SELECT id, name 
        FROM public.organizations 
        WHERE status = 'active'
        ORDER BY name
    LOOP
        BEGIN
            total_organizations := total_organizations + 1;
            
            -- Call the existing function for each organization
            SELECT public.admin_sync_stock_for_organization(org_record.id) INTO sync_result;
            
            successful_syncs := successful_syncs + 1;
            all_results := all_results || format('✓ %s: %s', org_record.name, sync_result) || E'\n';
            
        EXCEPTION WHEN OTHERS THEN
            failed_syncs := failed_syncs + 1;
            all_results := all_results || format('✗ %s: ERROR - %s', org_record.name, SQLERRM) || E'\n';
        END;
    END LOOP;
    
    RETURN format('=== GLOBAL STOCK SYNC COMPLETED ===\nTotal organizations: %s\nSuccessful: %s\nFailed: %s\n\nDetailed Results:\n%s', 
                  total_organizations, successful_syncs, failed_syncs, all_results);
END;
$$;

-- Create a cron job to run stock sync daily at 2 AM
SELECT cron.schedule(
    'daily-stock-sync-all-orgs',
    '0 2 * * *', -- Daily at 2:00 AM
    $$
    SELECT public.admin_sync_stock_for_all_organizations();
    $$
);