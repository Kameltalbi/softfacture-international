-- Créer une organisation temporaire pour les paiements d'abonnement
INSERT INTO public.organizations (
  id,
  name,
  status,
  plan,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Organisation temporaire - Abonnements',
  'pending',
  'essential',
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;