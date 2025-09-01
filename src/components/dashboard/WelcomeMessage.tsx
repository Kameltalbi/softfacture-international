import { useAuth } from '@/hooks/useAuth';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const WelcomeMessage = () => {
  const { profile, organization } = useAuth();
  const { loading } = useTrialStatus();
  const navigate = useNavigate();

  if (loading) return null;

  // Vérifier si c'est une nouvelle inscription (moins de 24h)
  const isNewUser = organization?.created_at 
    ? (new Date().getTime() - new Date(organization.created_at).getTime()) < (24 * 60 * 60 * 1000)
    : false;

  // Ne montrer le message que pour les utilisateurs avec le rôle "admin"
  if (!isNewUser || profile?.role !== 'admin') return null;

  const handleUpgradePlan = () => {
    navigate('/pricing');
  };

  return (
    <Card className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
      <div className="p-6">
        <div className="flex items-start space-x-4 mb-4">
          <div className="flex-shrink-0">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-green-900 mb-2">
              Bienvenue {profile?.first_name} 🎉
            </h3>
            <p className="text-green-800 mb-2">
              Votre compte gratuit est activé !
            </p>
            <p className="text-green-800 mb-2">
              Commencez dès maintenant à créer vos factures et découvrez toute la puissance de SoftFacture.
            </p>
            <p className="text-green-700 text-sm">
              N'oubliez pas de mettre à jour votre plan avant la fin de votre période d'essai pour continuer à travailler en toute tranquillité.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handleUpgradePlan}
            variant="outline"
            size="sm"
            className="text-green-700 border-green-300 hover:bg-green-100"
          >
            Mettre à jour mon plan
          </Button>
        </div>
      </div>
    </Card>
  );
};