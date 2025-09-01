import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Lock, Zap, Calendar, ArrowRight } from 'lucide-react';

interface Plan {
  name: string;
  currentPrice: string;
  additionalUserPrice?: number;
}

interface CheckoutSummaryProps {
  selectedPlan: Plan | undefined;
  selectedPeriod: 'yearly' | 'biennial';
  watchedAdditionalUsers: number;
  formatPrice: (amount: number) => string;
  calculateTotal: () => number;
  isSubmitting: boolean;
  konnectLoading: boolean;
  user: any;
}

export const CheckoutSummary: React.FC<CheckoutSummaryProps> = ({
  selectedPlan,
  selectedPeriod,
  watchedAdditionalUsers,
  formatPrice,
  calculateTotal,
  isSubmitting,
  konnectLoading,
  user
}) => {
  return (
    <div className="sticky top-8">
      {/* Récapitulatif */}
      <Card className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl shadow-lg border border-orange-100 mb-6">
        <CardHeader className="border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
              <Check className="w-5 h-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-gray-900">
                Récapitulatif
              </CardTitle>
              <p className="text-sm text-gray-600">Votre commande</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-700">
                {selectedPlan?.name} ({selectedPeriod === 'biennial' ? '2 fois par an' : 'annuel'})
              </span>
              <span className="font-semibold">
                {selectedPlan?.currentPrice || '0'}
              </span>
            </div>
          {watchedAdditionalUsers > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-700">
                {watchedAdditionalUsers} utilisateur(s) supplémentaire(s)
              </span>
              <span className="font-semibold">
                {formatPrice(watchedAdditionalUsers * (selectedPlan?.additionalUserPrice || 0))}
              </span>
            </div>
          )}
        </div>
        
        <div className="border-t pt-4">
          <div className="flex justify-between items-center font-bold text-lg text-[#6A9C89]">
            <span>Total à payer</span>
            <span className="text-2xl">{formatPrice(calculateTotal())}</span>
          </div>
        </div>

        {/* Avantages */}
        <div className="mt-6 space-y-3">
          <h4 className="font-semibold text-gray-900">Ce qui est inclus :</h4>
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Lock className="w-4 h-4 text-green-500" />
              <span>Paiement sécurisé</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Zap className="w-4 h-4 text-green-500" />
              <span>Accès immédiat</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4 text-green-500" />
              <span>Annulation à tout moment</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Bouton de soumission */}
    <Button
      type="submit"
      size="lg"
      disabled={isSubmitting || konnectLoading}
      className="w-full bg-[#6A9C89] hover:bg-[#5A8A75] py-4 text-lg font-semibold rounded-xl shadow-lg"
    >
      {isSubmitting || konnectLoading ? (
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          <span>Création en cours...</span>
        </div>
      ) : (
        <div className="flex items-center justify-center space-x-2">
          <span>{user ? 'Finaliser mon abonnement' : 'Créer mon compte'}</span>
          <ArrowRight className="w-5 h-5" />
        </div>
      )}
    </Button>
    
    <div className="text-center mt-4">
      <p className="text-sm text-gray-500">
        Total: <span className="font-semibold text-[#6A9C89]">{formatPrice(calculateTotal())}</span>
      </p>
    </div>
  </div>
  );
};