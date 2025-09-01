-- Mettre à jour toutes les factures avec statut 'validee' vers 'sent'
UPDATE invoices SET statut = 'sent' WHERE statut = 'validee';

-- Supprimer le statut 'validee' de l'enum
ALTER TYPE invoice_status_enum RENAME TO invoice_status_enum_old;

CREATE TYPE invoice_status_enum AS ENUM (
  'brouillon',
  'sent', 
  'payee',
  'annulee'
);

ALTER TABLE invoices ALTER COLUMN statut TYPE invoice_status_enum USING statut::text::invoice_status_enum;

DROP TYPE invoice_status_enum_old;