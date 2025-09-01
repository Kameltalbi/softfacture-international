import { AlertTriangle, Lock, Download, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { useTrialStatus } from '@/hooks/useTrialStatus';

export const TrialExpiredModal = () => {
  const { isTrialExpired, warningMessage, loading } = useTrialStatus();
  const navigate = useNavigate();

  if (loading || !isTrialExpired) {
    return null;
  }

  const handleUpgrade = () => {
    navigate('/pricing');
  };

  const handleContact = () => {
    navigate('/contact');
  };

  const handleExport = () => {
    // TODO: Implement data export functionality
    alert('Fonctionnalité d\'export à implémenter');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <Lock className="w-6 h-6 text-red-600" />
          </div>
          <CardTitle className="text-xl text-red-600">
            Essai expiré
          </CardTitle>
          <CardDescription className="text-gray-600">
            Votre période d'essai gratuit de 30 jours a expiré
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
              <p className="text-sm text-amber-800">
                {warningMessage}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={handleUpgrade}
              className="w-full bg-[#6A9C89] hover:bg-[#5A8A75] text-white"
              size="lg"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Mettre à niveau maintenant
            </Button>
            
            <Button 
              onClick={handleExport}
              variant="outline"
              className="w-full"
            >
              <Download className="w-4 h-4 mr-2" />
              Exporter mes données
            </Button>
            
            <Button 
              onClick={handleContact}
              variant="ghost"
              className="w-full"
            >
              Contacter le support
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center pt-4 border-t">
            <p>Vos données sont sauvegardées et sécurisées.</p>
            <p>Mettez à niveau pour continuer à utiliser SoftFacture.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 