-- Réparer la séquence de numérotation des factures pour éviter les doublons
-- Cette fonction identifie et corrige les problèmes de numérotation

-- Vérifier et réparer la séquence pour l'organisation actuelle
SELECT public.repair_invoice_sequence(
  (SELECT organization_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1),
  EXTRACT(year FROM CURRENT_DATE)::integer
);