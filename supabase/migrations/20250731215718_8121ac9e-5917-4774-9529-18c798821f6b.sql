-- Modifier la contrainte pour accepter 'validated' au lieu de 'validee'
ALTER TABLE public.credit_notes 
DROP CONSTRAINT IF EXISTS credit_notes_status_check;

-- Recréer la contrainte avec les bonnes valeurs
ALTER TABLE public.credit_notes 
ADD CONSTRAINT credit_notes_status_check 
CHECK (status IN ('draft', 'validated', 'sent', 'cancelled'));