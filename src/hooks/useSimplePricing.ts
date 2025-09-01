import { useState, useEffect } from 'react';
import { getPricingConfig, PricingPlan } from '@/utils/pricingConfig';

export type BillingPeriod = 'biennial' | 'yearly';

export function useSimplePricing() {
  const [selectedPeriod, setSelectedPeriod] = useState<BillingPeriod>('yearly');
  const [loading] = useState(false);

  const pricingConfig = getPricingConfig();

  const getPlanPrice = (plan: PricingPlan, period: BillingPeriod): number => {
    return period === 'biennial' ? plan.biennialPrice : plan.yearlyPrice;
  };

  const formatPlanPrice = (plan: PricingPlan, period: BillingPeriod): string => {
    const price = getPlanPrice(plan, period);
    return `${price} DT`;
  };

  const getBiennialEquivalent = (plan: PricingPlan, period: BillingPeriod): number => {
    if (period === 'yearly') {
      return plan.yearlyPrice / 12;
    }
    return plan.biennialPrice / 6;
  };

  const formatBiennialEquivalent = (plan: PricingPlan, period: BillingPeriod): string => {
    const price = getBiennialEquivalent(plan, period);
    return `${Math.round(price)} DT`;
  };

  const formatPeriod = (period: BillingPeriod): string => {
    return period === 'biennial' ? '/semestre' : '/an';
  };

  const plans = pricingConfig.plans.map(plan => {
    const currentPrice = getPlanPrice(plan, selectedPeriod);
    const monthlyEquivalent = selectedPeriod === 'yearly' ? currentPrice / 12 : currentPrice / 6;
    const biennialSavings = selectedPeriod === 'yearly' 
      ? Math.round(((plan.biennialPrice * 2) - plan.yearlyPrice) / 12)
      : 0;

    return {
      ...plan,
      currentPrice: `${currentPrice} DT`,
      monthlyEquivalent: `${Math.round(monthlyEquivalent)} DT`,
      savings: biennialSavings > 0 ? `${biennialSavings} DT` : null,
      priceValue: currentPrice
    };
  });

  return {
    pricingConfig,
    selectedPeriod,
    setSelectedPeriod,
    loading,
    plans,
    formatPlanPrice,
    formatBiennialEquivalent,
    formatPeriod,
    getPlanPrice
  };
}