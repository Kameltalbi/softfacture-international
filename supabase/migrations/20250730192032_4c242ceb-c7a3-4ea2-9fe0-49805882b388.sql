-- Corriger la contrainte pour permettre 'credit_note' au lieu de 'credit'
-- D'abord, supprimer l'ancienne contrainte s'il y en a une
ALTER TABLE public.document_numberings DROP CONSTRAINT IF EXISTS document_numberings_document_type_check;

-- Créer une nouvelle contrainte avec les bonnes valeurs
ALTER TABLE public.document_numberings ADD CONSTRAINT document_numberings_document_type_check 
CHECK (document_type IN ('invoice', 'quote', 'delivery_note', 'credit_note'));

-- Fonction pour initialiser les paramètres de numérotation pour une organisation
CREATE OR REPLACE FUNCTION public.initialize_document_numberings(org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Vérifier si l'organisation a déjà des paramètres de numérotation
  IF NOT EXISTS (
    SELECT 1 FROM public.document_numberings 
    WHERE organization_id = org_id
  ) THEN
    -- Créer les paramètres par défaut pour tous les types de documents
    INSERT INTO public.document_numberings (
      organization_id,
      document_type,
      prefix,
      format,
      next_number,
      reset_frequency
    ) VALUES 
    (org_id, 'invoice', 'F', 'yearly', 1, 'yearly'),
    (org_id, 'quote', 'DEVIS-', 'yearly', 1, 'yearly'),
    (org_id, 'delivery_note', 'BL-', 'yearly', 1, 'yearly'),
    (org_id, 'credit_note', 'AV-', 'yearly', 1, 'yearly');
  END IF;
END;
$function$;

-- Trigger pour initialiser automatiquement la numérotation lors de la création d'une organisation
CREATE OR REPLACE FUNCTION public.initialize_organization_numberings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Initialiser les paramètres de numérotation pour la nouvelle organisation
  PERFORM initialize_document_numberings(NEW.id);
  RETURN NEW;
END;
$function$;

-- Créer le trigger sur la table organizations
DROP TRIGGER IF EXISTS trigger_initialize_numberings ON public.organizations;
CREATE TRIGGER trigger_initialize_numberings
  AFTER INSERT ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION initialize_organization_numberings();

-- Initialiser les paramètres pour toutes les organisations existantes qui n'en ont pas
DO $$
DECLARE
  org_record RECORD;
BEGIN
  FOR org_record IN 
    SELECT id FROM public.organizations 
    WHERE id NOT IN (
      SELECT DISTINCT organization_id 
      FROM public.document_numberings
    )
  LOOP
    PERFORM initialize_document_numberings(org_record.id);
  END LOOP;
END $$;