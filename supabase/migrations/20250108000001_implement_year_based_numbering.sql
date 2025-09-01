-- =====================================================
-- IMPLEMENT YEAR-BASED DOCUMENT NUMBERING
-- Migration: 20250108000001_implement_year_based_numbering.sql
-- =====================================================

-- 1. Ensure numbering_sequences table exists with proper structure
CREATE TABLE IF NOT EXISTS public.numbering_sequences (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid NOT NULL,
    document_type text NOT NULL,
    year integer NOT NULL,
    month integer,
    current_number integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(organization_id, document_type, year, month)
);

-- 2. Enable RLS on numbering_sequences
ALTER TABLE public.numbering_sequences ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS policies for numbering_sequences
DROP POLICY IF EXISTS "Users can view their organization's numbering sequences" ON public.numbering_sequences;
CREATE POLICY "Users can view their organization's numbering sequences"
ON public.numbering_sequences FOR SELECT
USING (organization_id = get_user_organization_id());

DROP POLICY IF EXISTS "Users can insert numbering sequences for their organization" ON public.numbering_sequences;
CREATE POLICY "Users can insert numbering sequences for their organization"
ON public.numbering_sequences FOR INSERT
WITH CHECK (organization_id = get_user_organization_id());

DROP POLICY IF EXISTS "Users can update their organization's numbering sequences" ON public.numbering_sequences;
CREATE POLICY "Users can update their organization's numbering sequences"
ON public.numbering_sequences FOR UPDATE
USING (organization_id = get_user_organization_id());

DROP POLICY IF EXISTS "Users can delete their organization's numbering sequences" ON public.numbering_sequences;
CREATE POLICY "Users can delete their organization's numbering sequences"
ON public.numbering_sequences FOR DELETE
USING (organization_id = get_user_organization_id());

-- 4. Create function to generate year-based document numbers
CREATE OR REPLACE FUNCTION public.generate_year_based_document_number(
    p_organization_id uuid,
    p_document_type text,
    p_year integer DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_year integer;
    v_next_number integer;
    v_formatted_number text;
    v_prefix text;
    v_config record;
BEGIN
    -- Use provided year or current year
    v_year := COALESCE(p_year, EXTRACT(year FROM CURRENT_DATE));
    
    -- Get document configuration
    SELECT prefix, format INTO v_config
    FROM public.document_numberings
    WHERE organization_id = p_organization_id 
    AND document_type = p_document_type;
    
    -- Set default prefix if not configured
    v_prefix := COALESCE(v_config.prefix, 
        CASE p_document_type
            WHEN 'invoice' THEN 'F'
            WHEN 'quote' THEN 'DEVIS-'
            WHEN 'delivery_note' THEN 'BL-'
            WHEN 'credit_note' THEN 'AV-'
            ELSE p_document_type || '-'
        END
    );
    
    -- Get or create sequence for this year
    INSERT INTO public.numbering_sequences (
        organization_id,
        document_type,
        year,
        month,
        current_number
    )
    VALUES (
        p_organization_id,
        p_document_type,
        v_year,
        NULL, -- No month for yearly numbering
        0
    )
    ON CONFLICT (organization_id, document_type, year, month)
    DO UPDATE SET 
        current_number = numbering_sequences.current_number + 1,
        updated_at = now()
    RETURNING current_number INTO v_next_number;
    
    -- Generate formatted number
    v_formatted_number := v_prefix || v_year || '-' || LPAD(v_next_number::text, 4, '0');
    
    -- Ensure uniqueness
    WHILE EXISTS (
        SELECT 1 FROM public.invoices 
        WHERE invoice_number = v_formatted_number 
        AND organization_id = p_organization_id
        AND EXTRACT(year FROM date) = v_year
    ) LOOP
        -- If number exists, increment and try again
        UPDATE public.numbering_sequences 
        SET current_number = current_number + 1,
            updated_at = now()
        WHERE organization_id = p_organization_id 
        AND document_type = p_document_type 
        AND year = v_year 
        AND month IS NULL
        RETURNING current_number INTO v_next_number;
        
        v_formatted_number := v_prefix || v_year || '-' || LPAD(v_next_number::text, 4, '0');
    END LOOP;
    
    RETURN v_formatted_number;
END;
$function$;

-- 5. Create function to reset numbering for new year
CREATE OR REPLACE FUNCTION public.reset_numbering_for_new_year(
    p_organization_id uuid,
    p_year integer DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_year integer;
    v_reset_count integer := 0;
    v_document_type text;
    v_config record;
BEGIN
    -- Use provided year or current year
    v_year := COALESCE(p_year, EXTRACT(year FROM CURRENT_DATE));
    
    -- Reset document_numberings next_number to 1
    UPDATE public.document_numberings
    SET next_number = 1,
        updated_at = now()
    WHERE organization_id = p_organization_id;
    
    GET DIAGNOSTICS v_reset_count = ROW_COUNT;
    
    -- Clear existing numbering sequences for this year
    DELETE FROM public.numbering_sequences
    WHERE organization_id = p_organization_id
    AND year = v_year;
    
    -- Log the reset
    INSERT INTO public.audit_logs (
        organization_id,
        action,
        table_name,
        record_id,
        old_values,
        new_values,
        user_id
    ) VALUES (
        p_organization_id,
        'RESET_NUMBERING',
        'numbering_sequences',
        NULL,
        jsonb_build_object('year', v_year - 1),
        jsonb_build_object('year', v_year),
        auth.uid()
    );
    
    RETURN format('Numbering reset for year %s: %s document types affected', v_year, v_reset_count);
END;
$function$;

-- 6. Create audit_logs table for tracking resets
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid NOT NULL,
    action text NOT NULL,
    table_name text,
    record_id uuid,
    old_values jsonb,
    new_values jsonb,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now()
);

-- 7. Enable RLS on audit_logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies for audit_logs
CREATE POLICY "Users can view their organization's audit logs"
ON public.audit_logs FOR SELECT
USING (organization_id = get_user_organization_id());

CREATE POLICY "System can insert audit logs"
ON public.audit_logs FOR INSERT
WITH CHECK (true);

-- 9. Add comments for documentation
COMMENT ON FUNCTION generate_year_based_document_number(uuid, text, integer) IS 'Generates year-based document numbers with proper sequencing';
COMMENT ON FUNCTION reset_numbering_for_new_year(uuid, integer) IS 'Resets document numbering for a new year and logs the action';
COMMENT ON TABLE numbering_sequences IS 'Stores year-based document numbering sequences';
COMMENT ON TABLE audit_logs IS 'Audit trail for important system actions like numbering resets'; 