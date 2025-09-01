-- Supprimer la valeur par défaut temporairement
ALTER TABLE invoices ALTER COLUMN statut DROP DEFAULT;

-- Créer le nouvel enum sans 'validee'
CREATE TYPE invoice_status_enum_new AS ENUM (
  'brouillon',
  'sent',
  'payee', 
  'annulee'
);

-- Changer le type de colonne avec conversion
ALTER TABLE invoices ALTER COLUMN statut TYPE invoice_status_enum_new USING 
  CASE 
    WHEN statut = 'validee' THEN 'sent'::invoice_status_enum_new
    ELSE statut::text::invoice_status_enum_new
  END;

-- Supprimer l'ancien enum et renommer le nouveau
DROP TYPE invoice_status_enum;
ALTER TYPE invoice_status_enum_new RENAME TO invoice_status_enum;

-- Remettre la valeur par défaut
ALTER TABLE invoices ALTER COLUMN statut SET DEFAULT 'brouillon'::invoice_status_enum;