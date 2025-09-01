-- Créer une fonction pour mettre à jour le statut des factures basé sur les paiements
CREATE OR REPLACE FUNCTION update_invoice_status()
RETURNS TRIGGER AS $$
DECLARE
    invoice_record RECORD;
    total_paid DECIMAL;
BEGIN
    -- Récupérer les informations de la facture
    SELECT total_amount INTO invoice_record
    FROM invoices 
    WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);

    -- Calculer le total payé pour cette facture
    SELECT COALESCE(SUM(amount), 0) INTO total_paid
    FROM payments 
    WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id);

    -- Mettre à jour le montant payé et le statut de la facture
    UPDATE invoices 
    SET 
        amount_paid = total_paid,
        status = CASE 
            WHEN total_paid = 0 THEN 'unpaid'
            WHEN total_paid >= total_amount THEN 'paid'
            ELSE 'partially_paid'
        END,
        updated_at = NOW()
    WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Supprimer les anciens triggers s'ils existent
DROP TRIGGER IF EXISTS trigger_update_invoice_status_on_payment_insert ON payments;
DROP TRIGGER IF EXISTS trigger_update_invoice_status_on_payment_update ON payments;
DROP TRIGGER IF EXISTS trigger_update_invoice_status_on_payment_delete ON payments;

-- Créer les nouveaux triggers
CREATE TRIGGER trigger_update_invoice_status_on_payment_insert
    AFTER INSERT ON payments
    FOR EACH ROW
    EXECUTE FUNCTION update_invoice_status();

CREATE TRIGGER trigger_update_invoice_status_on_payment_update
    AFTER UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION update_invoice_status();

CREATE TRIGGER trigger_update_invoice_status_on_payment_delete
    AFTER DELETE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION update_invoice_status();

-- Mettre à jour tous les statuts de factures existants pour s'assurer qu'ils sont corrects
UPDATE invoices 
SET 
    amount_paid = COALESCE(payment_totals.total_paid, 0),
    status = CASE 
        WHEN COALESCE(payment_totals.total_paid, 0) = 0 THEN 'unpaid'
        WHEN COALESCE(payment_totals.total_paid, 0) >= total_amount THEN 'paid'
        ELSE 'partially_paid'
    END
FROM (
    SELECT 
        invoice_id,
        SUM(amount) as total_paid
    FROM payments 
    GROUP BY invoice_id
) payment_totals
WHERE invoices.id = payment_totals.invoice_id;

-- Mettre à jour les factures sans paiements
UPDATE invoices 
SET 
    amount_paid = 0,
    status = 'unpaid'
WHERE id NOT IN (SELECT DISTINCT invoice_id FROM payments WHERE invoice_id IS NOT NULL);