import { useState } from 'react';
import { useAuth } from './useAuth';

export const usePremiumFeatures = () => {
  const { organization } = useAuth();
  const [upgradePopup, setUpgradePopup] = useState({ isOpen: false, feature: '' });

  // Vérifier si l'utilisateur a accès aux fonctionnalités premium
  const hasPremiumAccess = () => {
    if (!organization) return false;
    return organization.plan === 'essential' || organization.plan === 'pro';
  };

  // Ouvrir la popup d'upgrade avec le nom de la fonctionnalité
  const showUpgradePopup = (featureName: string) => {
    if (!hasPremiumAccess()) {
      setUpgradePopup({ isOpen: true, feature: featureName });
      return false;
    }
    return true;
  };

  // Fermer la popup d'upgrade
  const closeUpgradePopup = () => {
    setUpgradePopup({ isOpen: false, feature: '' });
  };

  // Vérifier l'accès à une fonctionnalité spécifique
  const checkFeatureAccess = (featureName: string): boolean => {
    if (hasPremiumAccess()) {
      return true;
    }
    
    // Si pas d'accès premium, montrer la popup
    showUpgradePopup(featureName);
    return false;
  };

  // Limitations du plan gratuit
  const limitations = {
    maxInvoicesPerMonth: 10,
    maxClientsPerOrganization: 5,
    maxProductsPerOrganization: 20,
    hasCustomTemplates: false,
    hasAdvancedReports: false,
    hasMultiUserAccess: false,
    hasApiAccess: false,
    hasAutomaticBackup: false,
  };

  return {
    hasPremiumAccess: hasPremiumAccess(),
    checkFeatureAccess,
    showUpgradePopup,
    closeUpgradePopup,
    upgradePopup,
    limitations,
  };
};