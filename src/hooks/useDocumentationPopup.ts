import { useState, useEffect, useRef } from 'react';
import { useAuth } from './useAuth';

interface PopupState {
  shouldShow: boolean;
  popupShownCount: number; // Nombre de fois que le popup a été affiché
  loginCount: number;
  lastSessionId?: string;
}

const STORAGE_KEY = 'softfacture_docs_popup';
const MAX_POPUP_SHOWS = 2; // Afficher maximum 2 fois

export const useDocumentationPopup = () => {
  const { user, organization, loading } = useAuth();
  const [showPopup, setShowPopup] = useState(false);
  const hasProcessedSession = useRef(false);
  const currentSessionId = useRef(Math.random().toString(36).substring(7));

  useEffect(() => {
    if (loading || !user || !organization || hasProcessedSession.current) {
      return;
    }

    const checkAndUpdateLoginCount = () => {
      try {
        // Récupérer les données stockées pour toutes les organisations
        const storedData = localStorage.getItem(STORAGE_KEY);
        const allOrgData: Record<string, PopupState> = storedData ? JSON.parse(storedData) : {};
        
        const orgId = organization.id;
        const currentOrgData = allOrgData[orgId] || { 
          shouldShow: true, 
          loginCount: 0, 
          popupShownCount: 0 
        };

        // Vérifier si cette session a déjà été comptée
        if (currentOrgData.lastSessionId === currentSessionId.current) {
          // process.env.NODE_ENV !== "production" && console.log(`📊 Session already processed for org ${orgId}`); // 🧹 Removed in production
          return;
        }

        // Incrémenter le compteur de connexions pour cette nouvelle session
        const newLoginCount = currentOrgData.loginCount + 1;
        
        // Déterminer si on doit afficher le popup (première ou deuxième connexion, max 2 fois)
        const shouldShowPopup = currentOrgData.shouldShow && 
                               currentOrgData.popupShownCount < MAX_POPUP_SHOWS &&
                               (newLoginCount <= MAX_POPUP_SHOWS);

        // Mettre à jour les données
        const newPopupShownCount = shouldShowPopup ? currentOrgData.popupShownCount + 1 : currentOrgData.popupShownCount;
        
        allOrgData[orgId] = {
          ...currentOrgData,
          loginCount: newLoginCount,
          popupShownCount: newPopupShownCount,
          lastSessionId: currentSessionId.current,
          // Désactiver si on a atteint le maximum
          shouldShow: newPopupShownCount < MAX_POPUP_SHOWS
        };

        // Sauvegarder les données mises à jour
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allOrgData));

        // Afficher le popup si nécessaire
        if (shouldShowPopup) {
          setShowPopup(true);
        }

        // Marquer cette session comme traitée
        hasProcessedSession.current = true;

        process.env.NODE_ENV !== "production" && console.log(`📊 Documentation popup stats for org ${orgId}:`, {
          loginCount: newLoginCount,
          popupShownCount: newPopupShownCount,
          shouldShow: allOrgData[orgId].shouldShow,
          willShowPopup: shouldShowPopup,
          sessionId: currentSessionId.current
        });

      } catch (error) {
        process.env.NODE_ENV !== "production" && console.error('Error managing documentation popup state:', error);
      }
    };

    // Petite temporisation pour s'assurer que l'authentification est complète
    const timeoutId = setTimeout(checkAndUpdateLoginCount, 1000);

    return () => clearTimeout(timeoutId);
  }, [user, organization, loading]);

  const dismissPopup = () => {
    if (!organization) return;

    try {
      // Marquer le popup comme "ne plus afficher" pour cette organisation
      const storedData = localStorage.getItem(STORAGE_KEY);
      const allOrgData: Record<string, PopupState> = storedData ? JSON.parse(storedData) : {};
      
      const orgId = organization.id;
      allOrgData[orgId] = {
        ...(allOrgData[orgId] || { loginCount: 0, popupShownCount: 0 }),
        shouldShow: false,
        lastSessionId: allOrgData[orgId]?.lastSessionId
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(allOrgData));
      setShowPopup(false);

      // process.env.NODE_ENV !== "production" && console.log(`❌ Documentation popup dismissed for org ${orgId}`); // 🧹 Removed in production
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error dismissing documentation popup:', error);
    }
  };

  const resetPopupForOrganization = (orgId?: string) => {
    try {
      const targetOrgId = orgId || organization?.id;
      if (!targetOrgId) return;

      const storedData = localStorage.getItem(STORAGE_KEY);
      const allOrgData: Record<string, PopupState> = storedData ? JSON.parse(storedData) : {};
      
      allOrgData[targetOrgId] = {
        shouldShow: true,
        loginCount: 0,
        popupShownCount: 0,
        lastSessionId: undefined
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(allOrgData));
      
      // Reset aussi le flag de session actuelle
      hasProcessedSession.current = false;
      
      // process.env.NODE_ENV !== "production" && console.log(`🔄 Documentation popup reset for org ${targetOrgId}`); // 🧹 Removed in production
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error resetting documentation popup:', error);
    }
  };

  const getPopupStats = () => {
    if (!organization) return null;

    try {
      const storedData = localStorage.getItem(STORAGE_KEY);
      const allOrgData: Record<string, PopupState> = storedData ? JSON.parse(storedData) : {};
      return allOrgData[organization.id] || { shouldShow: true, loginCount: 0 };
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error getting popup stats:', error);
      return null;
    }
  };

  // 🛡️ DEBUG FUNCTIONS - DEVELOPMENT ONLY
  const forceShowPopup = () => {
    if (process.env.NODE_ENV !== 'production') {
      setShowPopup(true);
    } else {
      process.env.NODE_ENV !== "production" && console.warn('🚫 Debug function disabled in production');
    }
  };

  // Fonction de debug pour simuler la 2ème connexion
  const simulateSecondLogin = () => {
    if (process.env.NODE_ENV !== 'production') {
      if (!organization) return;
      
      try {
        const storedData = localStorage.getItem(STORAGE_KEY);
        const allOrgData: Record<string, PopupState> = storedData ? JSON.parse(storedData) : {};
        
        const orgId = organization.id;
        allOrgData[orgId] = {
          shouldShow: true,
          loginCount: 0, // Reset pour tester dès la première connexion
          popupShownCount: 0,
          lastSessionId: undefined
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(allOrgData));
        hasProcessedSession.current = false;
        
        // process.env.NODE_ENV !== "production" && console.log(`🧪 Reset popup data for org ${orgId}. Next login will show popup.`); // 🧹 Removed in production
      } catch (error) {
        process.env.NODE_ENV !== "production" && console.error('Error simulating second login:', error);
      }
    } else {
      process.env.NODE_ENV !== "production" && console.warn('🚫 Debug function disabled in production');
    }
  };

  // Fonction de debug pour nettoyer le localStorage
  const clearPopupData = () => {
    if (process.env.NODE_ENV !== 'production') {
      try {
        localStorage.removeItem(STORAGE_KEY);
        hasProcessedSession.current = false;
        setShowPopup(false);
        // process.env.NODE_ENV !== "production" && console.log(`🧹 Cleared all popup data`); // 🧹 Removed in production
      } catch (error) {
        process.env.NODE_ENV !== "production" && console.error('Error clearing popup data:', error);
      }
    } else {
      process.env.NODE_ENV !== "production" && console.warn('🚫 Debug function disabled in production');
    }
  };

  return {
    showPopup,
    dismissPopup,
    resetPopupForOrganization,
    getPopupStats,
    maxPopupShows: MAX_POPUP_SHOWS,
    // 🛡️ Debug functions (conditionally available)
    ...(process.env.NODE_ENV !== 'production' && {
      forceShowPopup,
      simulateSecondLogin,
      clearPopupData
    })
  };
}; 