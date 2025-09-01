-- Supprimer la valeur par défaut temporairement
ALTER TABLE invoices ALTER COLUMN statut DROP DEFAULT;

-- Mettre à jour toutes les factures en 'brouillon' vers 'sent'
UPDATE invoices SET statut = 'sent' WHERE statut = 'brouillon';

-- Créer le nouvel enum sans 'brouillon'
CREATE TYPE invoice_status_enum_new AS ENUM (
  'sent',
  'payee', 
  'annulee'
);

-- Changer le type de colonne
ALTER TABLE invoices ALTER COLUMN statut TYPE invoice_status_enum_new USING statut::text::invoice_status_enum_new;

-- Supprimer l'ancien enum et renommer le nouveau
DROP TYPE invoice_status_enum;
ALTER TYPE invoice_status_enum_new RENAME TO invoice_status_enum;

-- Remettre la valeur par défaut à 'sent' (non payée)
ALTER TABLE invoices ALTER COLUMN statut SET DEFAULT 'sent'::invoice_status_enum;

-- Supprimer tous les triggers qui empêchent les factures d'avoir un numéro dès la création
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_trigger ON invoices;
DROP TRIGGER IF EXISTS enforce_draft_invoice_rules_trigger_v2 ON invoices;

-- Les factures auront maintenant toujours un numéro et une date dès la création
-- Le trigger de génération de numéro reste actif pour les nouvelles factures