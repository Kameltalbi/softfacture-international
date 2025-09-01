-- Ajouter les champs prix aux articles des bons de livraison
ALTER TABLE delivery_note_items 
ADD COLUMN IF NOT EXISTS unit_price NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS tax_rate NUMERIC DEFAULT 20,
ADD COLUMN IF NOT EXISTS total_price NUMERIC DEFAULT 0;