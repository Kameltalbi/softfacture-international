-- Créer la table document_sequences pour gérer la numérotation
CREATE TABLE IF NOT EXISTS public.document_sequences (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid NOT NULL,
    document_type text NOT NULL,
    prefix text DEFAULT '',
    suffix text DEFAULT '',
    next_number integer NOT NULL DEFAULT 1,
    reset_period text DEFAULT 'yearly', -- 'monthly', 'yearly', 'none'
    last_reset_date date DEFAULT CURRENT_DATE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(organization_id, document_type)
);

-- Activer RLS
ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour document_sequences
CREATE POLICY "Users can view their organization's document sequences"
ON public.document_sequences FOR SELECT
USING (organization_id = get_user_organization_id());

CREATE POLICY "Users can insert document sequences for their organization"
ON public.document_sequences FOR INSERT
WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "Users can update their organization's document sequences"
ON public.document_sequences FOR UPDATE
USING (organization_id = get_user_organization_id());

-- Fonction pour générer un numéro de document
CREATE OR REPLACE FUNCTION public.generate_document_number(org_id uuid, doc_type text)
RETURNS text AS $$
DECLARE
    seq RECORD;
    new_number text;
    today date := CURRENT_DATE;
    formatted_number text;
BEGIN
    -- Verrouillage de la ligne concernée pour éviter les doublons
    SELECT * INTO seq
    FROM public.document_sequences
    WHERE organization_id = org_id AND document_type = doc_type
    FOR UPDATE;
    
    -- Si aucune séquence n'existe, la créer avec des valeurs par défaut
    IF NOT FOUND THEN
        INSERT INTO public.document_sequences (
            organization_id, 
            document_type, 
            prefix, 
            suffix, 
            next_number,
            reset_period
        ) VALUES (
            org_id, 
            doc_type, 
            CASE 
                WHEN doc_type = 'invoice' THEN 'F' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'quote' THEN 'DEVIS-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'delivery_note' THEN 'BL-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'credit_note' THEN 'AV-' || EXTRACT(year FROM today) || '-'
                ELSE doc_type || '-' || EXTRACT(year FROM today) || '-'
            END,
            '',
            1,
            'yearly'
        );
        
        -- Récupérer la nouvelle séquence
        SELECT * INTO seq
        FROM public.document_sequences
        WHERE organization_id = org_id AND document_type = doc_type
        FOR UPDATE;
    END IF;

    -- Reset périodique si nécessaire
    IF seq.reset_period = 'yearly' AND date_part('year', seq.last_reset_date) <> date_part('year', today) THEN
        UPDATE public.document_sequences
        SET next_number = 1, 
            last_reset_date = today,
            prefix = CASE 
                WHEN doc_type = 'invoice' THEN 'F' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'quote' THEN 'DEVIS-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'delivery_note' THEN 'BL-' || EXTRACT(year FROM today) || '-'
                WHEN doc_type = 'credit_note' THEN 'AV-' || EXTRACT(year FROM today) || '-'
                ELSE doc_type || '-' || EXTRACT(year FROM today) || '-'
            END,
            updated_at = now()
        WHERE organization_id = org_id AND document_type = doc_type;
        seq.next_number := 1;
    ELSIF seq.reset_period = 'monthly' AND 
          (date_part('year', seq.last_reset_date) <> date_part('year', today) OR
           date_part('month', seq.last_reset_date) <> date_part('month', today)) THEN
        UPDATE public.document_sequences
        SET next_number = 1, 
            last_reset_date = today,
            updated_at = now()
        WHERE organization_id = org_id AND document_type = doc_type;
        seq.next_number := 1;
    END IF;

    -- Génération du numéro formaté
    formatted_number := COALESCE(seq.prefix, '') || 
                       lpad(seq.next_number::text, 4, '0') || 
                       COALESCE(seq.suffix, '');

    -- Incrément du compteur
    UPDATE public.document_sequences
    SET next_number = seq.next_number + 1,
        updated_at = now()
    WHERE organization_id = org_id AND document_type = doc_type;

    RETURN formatted_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Modifier la table invoices pour avoir un numéro obligatoire
ALTER TABLE public.invoices 
ALTER COLUMN invoice_number SET NOT NULL;

-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS generate_invoice_number_trigger ON public.invoices;
DROP TRIGGER IF EXISTS generate_sequential_invoice_number_trigger ON public.invoices;

-- Créer un nouveau trigger pour générer automatiquement le numéro à la création
CREATE OR REPLACE FUNCTION public.auto_generate_invoice_number()
RETURNS trigger AS $$
BEGIN
    -- Si aucun numéro n'est fourni, le générer automatiquement
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number := generate_document_number(NEW.organization_id, 'invoice');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_generate_invoice_number_trigger
    BEFORE INSERT ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION auto_generate_invoice_number();

-- Initialiser les séquences pour les organisations existantes
INSERT INTO public.document_sequences (organization_id, document_type, prefix, next_number)
SELECT DISTINCT 
    organization_id,
    'invoice',
    'F' || EXTRACT(year FROM CURRENT_DATE) || '-',
    1
FROM public.invoices
WHERE organization_id NOT IN (
    SELECT organization_id 
    FROM public.document_sequences 
    WHERE document_type = 'invoice'
)
ON CONFLICT (organization_id, document_type) DO NOTHING;