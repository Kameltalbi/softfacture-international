import { useState, useEffect } from 'react';
import { getPricingConfig, getDefaultPricingConfig, PricingConfig, PricingPlan } from '@/utils/pricingConfig';

export type BillingPeriod = 'biennial' | 'yearly';

export function useDynamicPricing() {
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(getDefaultPricingConfig());
  const [selectedPeriod, setSelectedPeriod] = useState<BillingPeriod>('yearly');
  const [loading, setLoading] = useState(true);
  const [detectedCountry, setDetectedCountry] = useState<string>('INT');

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        setLoading(true);
        
        // Détection côté client pour obtenir l'IP réelle du visiteur
        const response = await fetch('https://ipapi.co/json/', {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
          signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
          const data = await response.json();
          const countryCode = data.country_code;
          
          if (process.env.NODE_ENV === 'development') {
            console.log('🔧 Pays détecté côté client:', countryCode);
            console.log('🔧 IP du visiteur:', data.ip);
          }
          
          setDetectedCountry(countryCode);
          
          // Utiliser uniquement la configuration TND
          const config = getPricingConfig();
          setPricingConfig(config);
          
        } else {
          throw new Error('Erreur lors de la détection du pays');
        }
        
      } catch (error) {
        console.error('Erreur lors de la détection côté client:', error);
        // Utiliser uniquement la configuration TND
        setPricingConfig(getPricingConfig());
        setDetectedCountry('INT');
      } finally {
        setLoading(false);
      }
    };

    detectUserCountry();
  }, []);

  // Obtenir le prix selon la période sélectionnée
  const getPlanPrice = (plan: PricingPlan, period: BillingPeriod): number => {
    if (period === 'biennial') {
      return plan.biennialPrice;
    } else {
      return plan.yearlyPrice;
    }
  };

  // Formater le prix avec la devise
  const formatPlanPrice = (plan: PricingPlan, period: BillingPeriod): string => {
    const price = getPlanPrice(plan, period);
    const { currency, symbol } = plan;

    if (currency === 'TND') {
      return `${price} ${symbol}`;
    } else if (currency === 'USD') {
      return `${symbol}${price}`;
    }
    
    return `${price} ${currency}`;
  };

  // Obtenir la période en texte
  const getPeriodText = (period: BillingPeriod): string => {
    return period === 'biennial' ? '2 fois par an' : 'par an';
  };

  // Calculer l'économie par rapport au prix biennal
  const calculateSavings = (plan: PricingPlan, period: BillingPeriod): number => {
    // Pas d'économie entre biennal et annuel
    return 0;
  };

  // Formater l'économie
  const formatSavings = (plan: PricingPlan, period: BillingPeriod): string => {
    const savings = calculateSavings(plan, period);
    if (savings <= 0) return '';

    const { currency, symbol } = plan;
    
    if (currency === 'TND') {
      return `Économisez ${savings} ${symbol}`;
    } else if (currency === 'USD') {
      return `Save ${symbol}${savings}`;
    }
    
    return `Économisez ${savings} ${currency}`;
  };

  // Obtenir le prix par semestre pour comparaison
  const getBiennialEquivalent = (plan: PricingPlan, period: BillingPeriod): number => {
    if (period === 'biennial') return plan.biennialPrice;
    
    const yearlyPrice = plan.yearlyPrice;
    return Math.round(yearlyPrice / 2);
  };

  // Formater le prix biennal équivalent
  const formatBiennialEquivalent = (plan: PricingPlan, period: BillingPeriod): string => {
    const price = getBiennialEquivalent(plan, period);
    const { currency, symbol } = plan;

    if (currency === 'TND') {
      return `${price} ${symbol}`;
    } else if (currency === 'USD') {
      return `${symbol}${price}`;
    }
    
    return `${price} ${currency}`;
  };

  // Vérifier si la détection est fiable
  const isDetectionReliable = (): boolean => {
    return detectedCountry !== 'INT' && detectedCountry !== 'Unknown';
  };

  // Obtenir le nom du pays détecté
  const getDetectedCountryName = (): string => {
    const countryNames: Record<string, string> = {
      'TN': 'Tunisie',
      'FR': 'France',
      'US': 'États-Unis',
      'CA': 'Canada',
      'GB': 'Royaume-Uni',
      'DE': 'Allemagne',
      'IT': 'Italie',
      'ES': 'Espagne',
      'BE': 'Belgique',
      'CH': 'Suisse',
      'NL': 'Pays-Bas',
      'AT': 'Autriche',
      'PT': 'Portugal',
      'IE': 'Irlande',
      'FI': 'Finlande',
      'GR': 'Grèce',
      'CY': 'Chypre',
      'MT': 'Malte',
      'SI': 'Slovénie',
      'SK': 'Slovaquie',
      'EE': 'Estonie',
      'LV': 'Lettonie',
      'LT': 'Lituanie',
      'LU': 'Luxembourg',
      'HR': 'Croatie',
      'BG': 'Bulgarie',
      'RO': 'Roumanie',
      'CZ': 'République tchèque',
      'PL': 'Pologne',
      'HU': 'Hongrie',
      'SE': 'Suède',
      'DK': 'Danemark',
      'NO': 'Norvège',
      'INT': 'International'
    };
    
    return countryNames[detectedCountry] || 'International';
  };

  // Obtenir les plans avec les prix calculés
  const plans = pricingConfig.plans.map(plan => {
    const calculatedPlan = {
      ...plan,
      currentPrice: formatPlanPrice(plan, selectedPeriod),
      savings: formatSavings(plan, selectedPeriod),
      monthlyEquivalent: formatBiennialEquivalent(plan, selectedPeriod),
      priceValue: getPlanPrice(plan, selectedPeriod)
    };
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔧 Plan calculé ${plan.name}:`, calculatedPlan);
    }
    return calculatedPlan;
  });

  return {
    pricingConfig,
    selectedPeriod,
    setSelectedPeriod,
    loading,
    detectedCurrency: pricingConfig.plans[0]?.currency || 'TND',
    detectedCountry,
    isDetectionReliable,
    getRegionName: getDetectedCountryName,
    getDetectedCountryName,
    plans,
    getPlanPrice,
    formatPlanPrice,
    getPeriodText,
    calculateSavings,
    formatSavings,
    getBiennialEquivalent,
    formatBiennialEquivalent
  };
} 