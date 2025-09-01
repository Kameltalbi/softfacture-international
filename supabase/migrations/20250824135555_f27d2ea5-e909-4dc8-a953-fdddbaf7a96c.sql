-- Supprimer toute contrainte de validation sur le statut des bons de livraison si elle existe
ALTER TABLE delivery_notes DROP CONSTRAINT IF EXISTS delivery_notes_status_check;

-- Créer une contrainte de validation correcte pour le statut
ALTER TABLE delivery_notes 
ADD CONSTRAINT delivery_notes_status_check 
CHECK (status IN ('pending', 'sent', 'delivered', 'signed'));