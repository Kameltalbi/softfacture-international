-- Créer une table pour stocker les références de paiement Konnect
CREATE TABLE public.konnect_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
  payment_ref TEXT UNIQUE NOT NULL,
  amount INTEGER NOT NULL, -- Montant en millimes TND
  status TEXT NOT NULL DEFAULT 'pending',
  pay_url TEXT,
  client_email TEXT,
  client_phone TEXT,
  client_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  konnect_response JSONB,
  webhook_logs JSONB[] DEFAULT '{}'
);

-- Activer RLS
ALTER TABLE public.konnect_payments ENABLE ROW LEVEL SECURITY;

-- Créer les politiques RLS
CREATE POLICY "Users can view their organization's Konnect payments" 
ON public.konnect_payments 
FOR SELECT 
USING (organization_id = get_user_organization_id());

CREATE POLICY "Users can insert Konnect payments in their organization" 
ON public.konnect_payments 
FOR INSERT 
WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "Users can update their organization's Konnect payments" 
ON public.konnect_payments 
FOR UPDATE 
USING (organization_id = get_user_organization_id());

-- Créer une fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION public.update_konnect_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour updated_at
CREATE TRIGGER update_konnect_payments_updated_at
BEFORE UPDATE ON public.konnect_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_konnect_payments_updated_at();