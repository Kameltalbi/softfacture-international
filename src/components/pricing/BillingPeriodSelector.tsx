import React from 'react';
import { BillingPeriod } from '@/hooks/useSimplePricing';

interface BillingPeriodSelectorProps {
  selectedPeriod: BillingPeriod;
  onPeriodChange: (period: BillingPeriod) => void;
  currency: string;
  symbol: string;
  isTunisia: boolean;
}

export function BillingPeriodSelector({ 
  selectedPeriod, 
  onPeriodChange, 
  isTunisia
}: BillingPeriodSelectorProps) {
  if (!isTunisia) {
    return null; // Si pas en Tunisie, on n'affiche pas le sélecteur
  }

  return (
    <div className="flex items-center justify-center space-x-1 bg-gray-100 rounded-lg p-1">
      <button
        type="button"
        onClick={() => onPeriodChange('biennial')}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
          selectedPeriod === 'biennial'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        Semestriel
      </button>
      <button
        type="button"
        onClick={() => onPeriodChange('yearly')}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
          selectedPeriod === 'yearly'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        Annuel
      </button>
    </div>
  );
}