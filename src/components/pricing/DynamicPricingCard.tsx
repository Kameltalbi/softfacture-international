import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, X, Users, Globe } from 'lucide-react';
import { PricingPlan } from '@/utils/pricingConfig';
import { BillingPeriod } from '@/hooks/useSimplePricing';

interface DynamicPricingCardProps {
  plan: PricingPlan & {
    currentPrice: string;
    savings: string | null;
    monthlyEquivalent: string;
    priceValue: number;
  };
  selectedPeriod: BillingPeriod;
  onSelectPlan: (plan: PricingPlan) => void;
  detectedRegion?: string;
  isDetectionReliable?: boolean;
}

export function DynamicPricingCard({
  plan,
  selectedPeriod,
  onSelectPlan,
  detectedRegion,
  isDetectionReliable
}: DynamicPricingCardProps) {
  return (
    <Card className={`relative h-full ${
      plan.popular 
        ? 'border-[#6A9C89] shadow-lg scale-105' 
        : 'border-gray-200'
    }`}>
      {/* Badge "Recommandé" */}
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <Badge className="bg-[#6A9C89] text-white px-4 py-1 rounded-full text-sm font-medium">
            Recommandé
          </Badge>
        </div>
      )}

      <CardHeader className="text-center pb-4">
        <CardTitle className="text-2xl text-gray-900 mb-2">
          {plan.name}
        </CardTitle>
        
        {/* Prix principal */}
        <div className="space-y-2">
          <div className="flex items-center justify-center space-x-2">
            <span className="text-4xl font-bold text-[#6A9C89]">
              {plan.currentPrice}
            </span>
          </div>
          
          {/* Période */}
          <p className="text-sm text-gray-600">
            {selectedPeriod === 'biennial' ? 'pour 6 mois' : 'par an'}
          </p>
          
          {/* Prix équivalent */}
          {plan.monthlyEquivalent && (
            <p className="text-xs text-gray-500">
              {plan.monthlyEquivalent}
            </p>
          )}
          
          {/* Économies */}
          {plan.savings && (
            <Badge variant="outline" className="text-green-600 border-green-600 text-xs">
              {plan.savings}
            </Badge>
          )}
        </div>

        {/* Détection de région */}
        {detectedRegion && isDetectionReliable && (
          <div className="flex items-center justify-center space-x-1 mt-2">
            <Globe className="w-3 h-3 text-gray-500" />
            <span className="text-xs text-gray-500">
              Prix pour {detectedRegion}
            </span>
          </div>
        )}

        <CardDescription className="mt-4 text-gray-600">
          {plan.currency === 'TND' 
            ? plan.name === 'Plan Essentiel' 
              ? 'Soit 30 DT/mois avec 2 mois gratuits'
              : 'Soit 40 DT/mois avec 2 mois gratuits'
            : 'Billed annually'
          }
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Utilisateurs inclus */}
        <div className="text-center">
          <div className="flex items-center justify-center space-x-1 mb-1">
            <Users className="w-4 h-4 text-[#6A9C89]" />
            <span className="text-sm font-medium">
              {plan.maxUsers} utilisateur{plan.maxUsers > 1 ? 's' : ''} inclus
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Utilisateur supplémentaire : {plan.additionalUserPrice} {plan.symbol}/mois
          </p>
        </div>

        {/* Fonctionnalités incluses */}
        <div>
          <h4 className="font-semibold mb-3 text-gray-900">Fonctionnalités incluses :</h4>
          <ul className="space-y-2">
            {plan.features.map((feature, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <Check className="h-4 w-4 text-[#6A9C89] mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Fonctionnalités non incluses */}
        {plan.excluded && plan.excluded.length > 0 && (
          <div>
            <h4 className="font-semibold mb-3 text-gray-500">Non inclus :</h4>
            <ul className="space-y-2">
              {plan.excluded.map((feature, idx) => (
                <li key={idx} className="flex items-start space-x-2">
                  <X className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-500">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bouton d'action */}
        <Button 
          variant={plan.popular ? "default" : "outline"}
          className={`w-full ${
            plan.popular 
              ? 'bg-[#6A9C89] hover:bg-[#5A8A75] text-white' 
              : 'border-[#6A9C89] text-[#6A9C89] hover:bg-[#6A9C89] hover:text-white'
          }`}
          onClick={() => onSelectPlan(plan)}
        >
          Commencer avec {plan.name}
        </Button>
      </CardContent>
    </Card>
  );
} 