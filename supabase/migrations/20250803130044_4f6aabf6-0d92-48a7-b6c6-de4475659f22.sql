-- Create promo codes table for superadmin management
CREATE TABLE public.promo_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC NOT NULL CHECK (discount_value > 0),
  max_uses INTEGER DEFAULT NULL, -- NULL = unlimited
  current_uses INTEGER NOT NULL DEFAULT 0,
  valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  active BOOLEAN NOT NULL DEFAULT true,
  applicable_plans TEXT[] DEFAULT '{}', -- Empty array = all plans
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  
  -- Constraints
  CHECK (valid_until IS NULL OR valid_until >= valid_from),
  CHECK (max_uses IS NULL OR max_uses > 0),
  CHECK (current_uses >= 0),
  CHECK (max_uses IS NULL OR current_uses <= max_uses)
);

-- Enable RLS
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

-- Create policies - only superadmins can manage promo codes
CREATE POLICY "Superadmins can create promo codes"
ON public.promo_codes
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  )
);

CREATE POLICY "Superadmins can view all promo codes"
ON public.promo_codes
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  )
);

CREATE POLICY "Superadmins can update promo codes"
ON public.promo_codes
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  )
);

CREATE POLICY "Superadmins can delete promo codes"
ON public.promo_codes
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'superadmin'
  )
);

-- Create function to validate and apply promo code
CREATE OR REPLACE FUNCTION public.validate_promo_code(
  p_code TEXT,
  p_plan TEXT DEFAULT NULL
)
RETURNS TABLE(
  valid BOOLEAN,
  discount_type TEXT,
  discount_value NUMERIC,
  message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  promo_record RECORD;
BEGIN
  -- Find the promo code
  SELECT * INTO promo_record
  FROM public.promo_codes
  WHERE code = UPPER(TRIM(p_code))
    AND active = true;

  -- Check if code exists
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::NUMERIC, 'Code promo invalide'::TEXT;
    RETURN;
  END IF;

  -- Check if code is still valid (date)
  IF promo_record.valid_from > CURRENT_DATE THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::NUMERIC, 'Ce code promo n''est pas encore actif'::TEXT;
    RETURN;
  END IF;

  IF promo_record.valid_until IS NOT NULL AND promo_record.valid_until < CURRENT_DATE THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::NUMERIC, 'Ce code promo a expiré'::TEXT;
    RETURN;
  END IF;

  -- Check usage limits
  IF promo_record.max_uses IS NOT NULL AND promo_record.current_uses >= promo_record.max_uses THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::NUMERIC, 'Ce code promo a atteint sa limite d''utilisation'::TEXT;
    RETURN;
  END IF;

  -- Check applicable plans
  IF array_length(promo_record.applicable_plans, 1) > 0 AND p_plan IS NOT NULL THEN
    IF NOT (p_plan = ANY(promo_record.applicable_plans)) THEN
      RETURN QUERY SELECT false, NULL::TEXT, NULL::NUMERIC, 'Ce code promo n''est pas applicable à votre plan'::TEXT;
      RETURN;
    END IF;
  END IF;

  -- Code is valid
  RETURN QUERY SELECT 
    true, 
    promo_record.discount_type, 
    promo_record.discount_value, 
    'Code promo valide'::TEXT;
END;
$function$;

-- Create function to use promo code (increment usage)
CREATE OR REPLACE FUNCTION public.use_promo_code(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  UPDATE public.promo_codes 
  SET current_uses = current_uses + 1,
      updated_at = now()
  WHERE code = UPPER(TRIM(p_code))
    AND active = true;
    
  RETURN FOUND;
END;
$function$;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_promo_codes_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE TRIGGER update_promo_codes_updated_at
  BEFORE UPDATE ON public.promo_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_promo_codes_updated_at();