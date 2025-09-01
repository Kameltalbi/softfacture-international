import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FormField, FormItem } from '@/components/ui/form';
import { Star } from 'lucide-react';
import { BillingPeriodSelector } from '@/components/pricing/BillingPeriodSelector';

interface CheckoutFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  plan: string;
  additionalUsers: number;
  paymentMethod: 'card' | 'bank_transfer' | 'check' | 'cash';
  confirmPayment: boolean;
}

interface Plan {
  name: string;
  currentPrice: string;
  maxUsers: number;
  popular?: boolean;
  monthlyEquivalent?: string;
  additionalUserPrice?: number;
  currency?: string;
  symbol?: string;
}

interface PlanSelectorProps {
  form: UseFormReturn<CheckoutFormData>;
  plans: Plan[];
  selectedPlan: Plan | undefined;
  selectedPeriod: 'yearly' | 'biennial';
  setSelectedPeriod: (period: 'yearly' | 'biennial') => void;
  detectedCountry: string;
  watchedAdditionalUsers: number;
  formatPrice: (amount: number) => string;
}

export const PlanSelector: React.FC<PlanSelectorProps> = ({
  form,
  plans,
  selectedPlan,
  selectedPeriod,
  setSelectedPeriod,
  detectedCountry,
  watchedAdditionalUsers,
  formatPrice
}) => {
  return (
    <Card className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl shadow-lg border border-green-100">
      <CardHeader className="border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-[#D96C4F] rounded-full flex items-center justify-center">
            <Star className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-gray-900">
              Choix du plan
            </CardTitle>
            <p className="text-sm text-gray-600">Sélectionnez votre formule</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        
        {/* Sélecteur de période */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">Période de facturation</label>
          <div className="flex justify-center">
            <BillingPeriodSelector
              selectedPeriod={selectedPeriod}
              onPeriodChange={setSelectedPeriod}
              currency={selectedPlan?.currency || 'TND'}
              symbol={selectedPlan?.symbol || 'د.ت'}
              isTunisia={detectedCountry === 'TN'}
            />
          </div>
        </div>

        {/* Plans */}
        <FormField
          control={form.control}
          name="plan"
          render={({ field }) => (
            <FormItem>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="grid md:grid-cols-2 gap-4"
              >
                {plans.map((plan) => (
                  <Label
                    key={plan.name}
                    htmlFor={plan.name}
                    className={`cursor-pointer rounded-xl border-2 p-6 hover:border-[#6A9C89] hover:shadow-lg transition-all duration-300 ${
                      field.value === plan.name 
                        ? 'border-[#6A9C89] bg-[#6A9C89]/5 shadow-lg' 
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">{plan.name}</h3>
                        {plan.popular && (
                          <div className="inline-flex items-center bg-[#D96C4F] text-white text-xs px-3 py-1 rounded-full">
                            <Star className="w-3 h-3 mr-1" />
                            Recommandé
                          </div>
                        )}
                      </div>
                      <div className="text-3xl font-bold text-[#6A9C89]">
                        {plan.currentPrice}
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">
                          {plan.maxUsers} utilisateur{plan.maxUsers > 1 ? 's' : ''} inclus
                        </p>
                         {plan.monthlyEquivalent && (
                           <p className="text-xs text-gray-500">
                             {plan.monthlyEquivalent}
                           </p>
                         )}
                      </div>
                      <RadioGroupItem value={plan.name} id={plan.name} className="sr-only" />
                    </div>
                  </Label>
                ))}
              </RadioGroup>
            </FormItem>
          )}
        />

        {/* Utilisateurs supplémentaires */}
        <div className="space-y-3">
          <Label className="text-base font-medium">Utilisateurs supplémentaires</Label>
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const current = form.getValues('additionalUsers');
                if (current > 0) {
                  form.setValue('additionalUsers', current - 1);
                }
              }}
              className="w-10 h-10 rounded-full"
            >
              -
            </Button>
            <span className="text-lg font-semibold min-w-[2rem] text-center">
              {watchedAdditionalUsers}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const current = form.getValues('additionalUsers');
                form.setValue('additionalUsers', current + 1);
              }}
              className="w-10 h-10 rounded-full"
            >
              +
            </Button>
            <span className="text-sm text-gray-600 ml-2">
              {formatPrice(selectedPlan?.additionalUserPrice || 0)} par utilisateur/mois
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};