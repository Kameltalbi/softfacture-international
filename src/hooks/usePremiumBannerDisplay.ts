import { useState, useEffect, useRef } from 'react';
import { useAuth } from './useAuth';

interface BannerState {
  shouldShow: boolean;
  bannerShownCount: number;
  lastShownDate: string;
  lastShownTime: number;
  sessionId: string;
}

const STORAGE_KEY = 'premium-banner-display';
const MAX_BANNER_SHOWS_PER_DAY = 3;
const BANNER_DISPLAY_DURATION = 2 * 60 * 1000; // 2 minutes en millisecondes
const MIN_TIME_BETWEEN_SHOWS = 60 * 60 * 1000; // 1 heure en millisecondes

export const usePremiumBannerDisplay = () => {
  const { organization, user } = useAuth();
  const [showBanner, setShowBanner] = useState(false);
  const hasProcessedSession = useRef(false);
  const currentSessionId = useRef(Math.random().toString(36).substring(7));

  useEffect(() => {
    if (!organization || !user || hasProcessedSession.current) return;

    // Ne pas afficher si l'utilisateur a déjà un plan premium
    const hasPremiumPlan = organization.plan === 'essential' || organization.plan === 'pro';
    if (hasPremiumPlan) {
      setShowBanner(false);
      hasProcessedSession.current = true;
      return;
    }

    const orgId = organization.id;
    const today = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD
    const now = Date.now();

    try {
      const storedData = localStorage.getItem(`${STORAGE_KEY}-${orgId}`);
      let bannerState: BannerState;

      if (storedData) {
        bannerState = JSON.parse(storedData);
        
        // Reset compteur si nouvelle journée
        if (bannerState.lastShownDate !== today) {
          bannerState.bannerShownCount = 0;
          bannerState.lastShownDate = today;
        }
      } else {
        bannerState = {
          shouldShow: true,
          bannerShownCount: 0,
          lastShownDate: today,
          lastShownTime: 0,
          sessionId: currentSessionId.current,
        };
      }

      // Vérifier si on peut afficher le bandeau
      const canShow = 
        bannerState.bannerShownCount < MAX_BANNER_SHOWS_PER_DAY &&
        (now - bannerState.lastShownTime) >= MIN_TIME_BETWEEN_SHOWS &&
        bannerState.sessionId !== currentSessionId.current;

      if (canShow) {
        // Mettre à jour l'état
        bannerState.bannerShownCount += 1;
        bannerState.lastShownTime = now;
        bannerState.sessionId = currentSessionId.current;

        // Sauvegarder
        localStorage.setItem(`${STORAGE_KEY}-${orgId}`, JSON.stringify(bannerState));

        // Afficher le bandeau
        setShowBanner(true);

        // Masquer après 2 minutes
        setTimeout(() => {
          setShowBanner(false);
        }, BANNER_DISPLAY_DURATION);
      }

      hasProcessedSession.current = true;
    } catch (error) {
      console.error('Erreur lors de la gestion du bandeau premium:', error);
    }
  }, [organization, user]);

  const dismissBanner = () => {
    setShowBanner(false);
    
    // Optionnellement, on peut marquer comme fermé manuellement
    if (organization) {
      const orgId = organization.id;
      const storedData = localStorage.getItem(`${STORAGE_KEY}-${orgId}`);
      if (storedData) {
        const bannerState = JSON.parse(storedData);
        bannerState.lastShownTime = Date.now();
        localStorage.setItem(`${STORAGE_KEY}-${orgId}`, JSON.stringify(bannerState));
      }
    }
  };

  const resetBannerForOrganization = (orgId?: string) => {
    const targetOrgId = orgId || organization?.id;
    if (targetOrgId) {
      localStorage.removeItem(`${STORAGE_KEY}-${targetOrgId}`);
    }
  };

  const getBannerStats = () => {
    if (!organization) return null;
    
    try {
      const storedData = localStorage.getItem(`${STORAGE_KEY}-${organization.id}`);
      if (storedData) {
        return JSON.parse(storedData);
      }
    } catch (error) {
      console.error('Erreur lors de la récupération des stats du bandeau:', error);
    }
    return null;
  };

  return {
    showBanner,
    dismissBanner,
    resetBannerForOrganization,
    getBannerStats,
    maxBannerShowsPerDay: MAX_BANNER_SHOWS_PER_DAY,
    bannerDisplayDuration: BANNER_DISPLAY_DURATION,
    minTimeBetweenShows: MIN_TIME_BETWEEN_SHOWS,
  };
};