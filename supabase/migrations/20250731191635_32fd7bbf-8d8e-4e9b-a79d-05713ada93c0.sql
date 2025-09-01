-- Exécuter la suppression de toutes les factures pour votre organisation
-- ATTENTION : Cette action supprimera DÉFINITIVEMENT toutes vos factures !

SELECT delete_all_organization_invoices(get_user_organization_id());