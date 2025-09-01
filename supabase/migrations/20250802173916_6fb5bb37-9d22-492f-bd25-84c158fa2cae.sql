-- Créer le nouvel enum sans 'validee'
CREATE TYPE invoice_status_enum_new AS ENUM (
  'brouillon',
  'sent',
  'payee', 
  'annulee'
);

-- Mettre à jour les factures 'validee' vers 'sent' avant de changer le type
UPDATE invoices SET statut = 'sent'::invoice_status_enum_new::text::invoice_status_enum WHERE statut = 'validee';

-- Changer le type de colonne
ALTER TABLE invoices ALTER COLUMN statut TYPE invoice_status_enum_new USING 
  CASE 
    WHEN statut = 'validee' THEN 'sent'::invoice_status_enum_new
    ELSE statut::text::invoice_status_enum_new
  END;

-- Supprimer l'ancien enum et renommer le nouveau
DROP TYPE invoice_status_enum;
ALTER TYPE invoice_status_enum_new RENAME TO invoice_status_enum;