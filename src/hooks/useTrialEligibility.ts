import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useTrialEligibility = (email?: string) => {
  const [isEligibleForTrial, setIsEligibleForTrial] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkTrialEligibility = async () => {
      if (!email) return;
      
      setLoading(true);
      try {
        // Vérifier si cet email a déjà bénéficié d'un essai gratuit
        const { data: existingOrg } = await supabase
          .from('organizations')
          .select('id, plan, subscription_start')
          .eq('email', email)
          .single();

        if (existingOrg) {
          // Si l'organisation existe et a déjà eu un plan, pas éligible
          setIsEligibleForTrial(false);
        } else {
          setIsEligibleForTrial(true);
        }
      } catch (error) {
        console.error('Error checking trial eligibility:', error);
        // En cas d'erreur, on assume qu'il est éligible
        setIsEligibleForTrial(true);
      } finally {
        setLoading(false);
      }
    };

    checkTrialEligibility();
  }, [email]);

  return { isEligibleForTrial, loading };
};