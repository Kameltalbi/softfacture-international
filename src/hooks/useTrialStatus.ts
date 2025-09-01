import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

export const useTrialStatus = () => {
  const { organization, profile } = useAuth();
  const [trialDaysRemaining, setTrialDaysRemaining] = useState<number | null>(null);
  const [shouldShowWarning, setShouldShowWarning] = useState(false);
  const [isTrialExpired, setIsTrialExpired] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [shouldShowUpgradeBanner, setShouldShowUpgradeBanner] = useState(false);

  useEffect(() => {
    const fetchTrialStatus = async () => {
      console.log('🔍 useTrialStatus - Début vérification:', {
        organizationId: organization?.id,
        profileRole: profile?.role,
        profileId: profile?.id
      });

      if (!organization?.id) {
        console.log('❌ Pas d\'organisation, loading=false');
        setLoading(false);
        return;
      }

      // BYPASS ABSOLU pour les superadmins
      if (profile?.role === 'superadmin') {
        console.log('✅ SUPERADMIN DETECTÉ - Bypass complet de l\'essai');
        setTrialDaysRemaining(999);
        setShouldShowWarning(false);
        setIsTrialExpired(false); // CRITIQUE: Forcer à false
        setShouldShowUpgradeBanner(false);
        setWarningMessage('');
        setLoading(false);
        return;
      }

      try {
        // Vérifier d'abord si l'organisation a un abonnement payant actif
        const currentDate = new Date();
        const subscriptionEnd = (organization as any).subscription_end ? new Date((organization as any).subscription_end) : null;
        
        // Si subscription_end existe et est dans le futur, l'organisation a un abonnement payant
        if (subscriptionEnd && subscriptionEnd > currentDate) {
          console.log('✅ Abonnement payant actif jusqu\'au:', subscriptionEnd.toLocaleDateString());
          setTrialDaysRemaining(999); // Abonnement payant = pas de limite d'essai
          setShouldShowWarning(false);
          setIsTrialExpired(false);
          setShouldShowUpgradeBanner(false);
          setWarningMessage('');
          setLoading(false);
          return;
        }
        
        // Sinon, calculer l'essai gratuit basé sur created_at
        const trialStartDate = organization.created_at ? new Date(organization.created_at) : new Date();
        const daysSinceStart = Math.floor((currentDate.getTime() - trialStartDate.getTime()) / (1000 * 60 * 60 * 24));
        
        let daysRemaining = Math.max(0, 30 - daysSinceStart);
        
        if (daysSinceStart < 30) {
          daysRemaining = Math.max(1, 30 - daysSinceStart);
        } else {
          daysRemaining = 0;
        }
        
        console.log('📅 Essai gratuit - Jours restants:', daysRemaining, 'Jours écoulés:', daysSinceStart);
        
        setTrialDaysRemaining(daysRemaining);
        
        if (daysSinceStart > 3) {
          setShouldShowUpgradeBanner(true);
        }
        
        if (daysRemaining <= 10 && daysRemaining > 0 && daysSinceStart >= 20) {
          setShouldShowWarning(true);
          setWarningMessage(`Il vous reste ${daysRemaining} jour${daysRemaining > 1 ? 's' : ''} d'essai gratuit`);
        } else if (daysRemaining === 0 && daysSinceStart >= 30) {
          setIsTrialExpired(true);
          setShouldShowWarning(true);
          setWarningMessage('Votre période d\'essai gratuit est terminée. Passez à un plan payant pour continuer.');
        }

      } catch (error) {
        console.error('Error fetching trial status:', error);
        setIsTrialExpired(false);
      } finally {
        setLoading(false);
      }
    };

    fetchTrialStatus();
  }, [organization?.id, organization?.created_at, profile?.role]);

  const finalResult = {
    trialDaysRemaining,
    shouldShowWarning,
    isTrialExpired: profile?.role === 'superadmin' ? false : isTrialExpired, // DOUBLE SÉCURITÉ
    warningMessage,
    shouldShowUpgradeBanner,
    loading
  };

  console.log('🔄 useTrialStatus - Résultat final:', finalResult);

  return finalResult;
};