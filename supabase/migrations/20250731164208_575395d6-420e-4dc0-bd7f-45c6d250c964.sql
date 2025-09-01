-- Nettoyer les factures brouillon qui ont encore des numéros et dates
-- Toutes les factures en statut 'brouillon' ne doivent pas avoir de numéro ni de date

UPDATE invoices 
SET 
  invoice_number = NULL,
  date = NULL,
  updated_at = now()
WHERE statut = 'brouillon' 
  AND (invoice_number IS NOT NULL OR date IS NOT NULL);