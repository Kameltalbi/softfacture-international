-- Supprimer la valeur par défaut temporairement
ALTER TABLE invoices ALTER COLUMN statut DROP DEFAULT;

-- Créer le nouvel enum avec les bons statuts
CREATE TYPE invoice_status_enum_new AS ENUM (
  'unpaid',
  'sent', 
  'paid',
  'cancelled'
);

-- Changer le type de colonne
ALTER TABLE invoices ALTER COLUMN statut TYPE invoice_status_enum_new USING 
  CASE 
    WHEN statut = 'sent' THEN 'unpaid'::invoice_status_enum_new
    WHEN statut = 'payee' THEN 'paid'::invoice_status_enum_new
    WHEN statut = 'annulee' THEN 'cancelled'::invoice_status_enum_new
    ELSE 'unpaid'::invoice_status_enum_new
  END;

-- Supprimer l'ancien enum et renommer le nouveau
DROP TYPE invoice_status_enum;
ALTER TYPE invoice_status_enum_new RENAME TO invoice_status_enum;

-- Remettre la valeur par défaut à 'unpaid' (non payée)
ALTER TABLE invoices ALTER COLUMN statut SET DEFAULT 'unpaid'::invoice_status_enum;