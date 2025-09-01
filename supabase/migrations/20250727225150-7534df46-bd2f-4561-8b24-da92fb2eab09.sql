-- Créer la table konnect_payments pour stocker les paiements Konnect
CREATE TABLE public.konnect_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  invoice_id TEXT NOT NULL, -- Peut être un ID de facture ou un ID d'abonnement
  payment_ref TEXT UNIQUE NOT NULL,
  amount INTEGER NOT NULL, -- Montant en millimes
  status TEXT NOT NULL DEFAULT 'pending',
  pay_url TEXT,
  client_email TEXT NOT NULL,
  client_phone TEXT,
  client_name TEXT NOT NULL,
  konnect_response JSONB,
  webhook_logs JSONB[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Activer RLS
ALTER TABLE public.konnect_payments ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs ne voient que les paiements de leur organisation
CREATE POLICY "Users can view their organization konnect payments" 
ON public.konnect_payments 
FOR SELECT 
USING (organization_id = get_user_organization_id());

CREATE POLICY "Users can insert their organization konnect payments" 
ON public.konnect_payments 
FOR INSERT 
WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "Users can update their organization konnect payments" 
ON public.konnect_payments 
FOR UPDATE 
USING (organization_id = get_user_organization_id());

-- Index pour optimiser les recherches
CREATE INDEX idx_konnect_payments_organization_id ON public.konnect_payments(organization_id);
CREATE INDEX idx_konnect_payments_payment_ref ON public.konnect_payments(payment_ref);
CREATE INDEX idx_konnect_payments_invoice_id ON public.konnect_payments(invoice_id);

-- Trigger pour mettre à jour updated_at
CREATE TRIGGER update_konnect_payments_updated_at
BEFORE UPDATE ON public.konnect_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_konnect_payments_updated_at();