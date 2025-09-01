-- Ajouter une vue pour calculer le CA net (avec déduction des avoirs)
CREATE OR REPLACE FUNCTION get_net_revenue_with_credit_notes(
    org_id UUID,
    start_date DATE,
    end_date DATE
) 
RETURNS TABLE (
    net_revenue NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH invoice_revenue AS (
        SELECT 
            COALESCE(SUM(i.total_amount - i.tax_amount), 0) as invoice_total
        FROM invoices i
        WHERE i.organization_id = org_id
        AND i.date BETWEEN start_date AND end_date
        AND i.est_annulee = false
        AND i.status != 'cancelled'
    ),
    credit_note_deductions AS (
        SELECT 
            COALESCE(SUM(cn.total_amount), 0) as credit_total
        FROM credit_notes cn
        WHERE cn.organization_id = org_id
        AND cn.date BETWEEN start_date AND end_date
        AND cn.status NOT IN ('draft', 'cancelled')
    )
    SELECT 
        GREATEST(
            (SELECT invoice_total FROM invoice_revenue) - (SELECT credit_total FROM credit_note_deductions),
            0
        ) as net_revenue;
END;
$$;