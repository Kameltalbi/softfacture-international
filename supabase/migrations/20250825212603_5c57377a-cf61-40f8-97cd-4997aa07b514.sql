-- Supprimer d'abord les triggers qui dépendent des fonctions
DROP TRIGGER IF EXISTS sync_sequences_on_numbering_change ON public.document_numberings;
DROP TRIGGER IF EXISTS sync_numbering_sequences_trigger ON public.document_numberings;

-- Maintenant supprimer les fonctions obsolètes qui utilisent numbering_sequences
DROP FUNCTION IF EXISTS public.sync_numbering_sequences_on_config_change() CASCADE;
DROP FUNCTION IF EXISTS public.generate_sequential_invoice_number() CASCADE;
DROP FUNCTION IF EXISTS public.validate_invoice_with_number(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.generate_invoice_number_at_creation() CASCADE;
DROP FUNCTION IF EXISTS public.repair_invoice_sequence(uuid, integer) CASCADE;
DROP FUNCTION IF EXISTS public.reset_invoice_sequence_to_settings(uuid, integer) CASCADE;
DROP FUNCTION IF EXISTS public.get_next_document_number(uuid, text, text, text, text) CASCADE;

-- Supprimer la table numbering_sequences si elle existe encore
DROP TABLE IF EXISTS public.numbering_sequences CASCADE;

-- Reconstruire une fonction simple pour générer les numéros de documents
CREATE OR REPLACE FUNCTION public.generate_document_number(org_id uuid, doc_type text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  config_record RECORD;
  next_num INTEGER;
  formatted_number TEXT;
  current_year INTEGER;
BEGIN
  current_year := EXTRACT(year FROM CURRENT_DATE);
  
  -- Récupérer la configuration de numérotation
  SELECT * INTO config_record
  FROM public.document_numberings
  WHERE organization_id = org_id 
    AND document_type = doc_type;
  
  IF NOT FOUND THEN
    -- Créer une configuration par défaut si elle n'existe pas
    INSERT INTO public.document_numberings (
      organization_id,
      document_type,
      prefix,
      format,
      next_number,
      reset_frequency
    ) VALUES (
      org_id,
      doc_type,
      CASE 
        WHEN doc_type = 'invoice' THEN 'F'
        WHEN doc_type = 'quote' THEN 'DEVIS-'
        WHEN doc_type = 'credit_note' THEN 'AV-'
        WHEN doc_type = 'delivery_note' THEN 'BL-'
        ELSE 'DOC-'
      END,
      'yearly',
      1,
      'yearly'
    ) RETURNING * INTO config_record;
  END IF;
  
  next_num := config_record.next_number;
  
  -- Générer le numéro formaté
  IF config_record.format = 'yearly' THEN
    formatted_number := config_record.prefix || current_year || '-' || LPAD(next_num::TEXT, 4, '0');
  ELSE
    formatted_number := config_record.prefix || LPAD(next_num::TEXT, 4, '0');
  END IF;
  
  -- Incrémenter le compteur
  UPDATE public.document_numberings
  SET next_number = next_number + 1,
      updated_at = now()
  WHERE id = config_record.id;
  
  RETURN formatted_number;
END;
$function$;