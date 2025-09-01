import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, RefreshCw, ArrowLeft } from 'lucide-react';

const PaymentFailedPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const invoiceId = searchParams.get('invoice');
  const paymentRef = searchParams.get('payment_ref');

  const handleRetry = () => {
    if (invoiceId) {
      // Rediriger vers la page de la facture pour réessayer le paiement
      navigate(`/invoices`);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
            <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-red-600 dark:text-red-400">
            Paiement échoué
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-muted-foreground">
              Votre paiement n'a pas pu être traité.
            </p>
            {invoiceId && (
              <p className="text-sm text-muted-foreground mt-2">
                Facture: <span className="font-mono">{invoiceId}</span>
              </p>
            )}
            {paymentRef && (
              <p className="text-sm text-muted-foreground">
                Référence: <span className="font-mono">{paymentRef}</span>
              </p>
            )}
          </div>

          <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
            <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">
              Que faire maintenant ?
            </h3>
            <ul className="space-y-1 text-sm text-red-700 dark:text-red-300">
              <li>• Vérifiez les informations de votre carte</li>
              <li>• Assurez-vous d'avoir suffisamment de fonds</li>
              <li>• Contactez votre banque si le problème persiste</li>
              <li>• Essayez une autre carte de paiement</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleRetry} 
              className="w-full"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Réessayer le paiement
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => navigate('/dashboard')}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour au tableau de bord
            </Button>
          </div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Besoin d'aide ? <br />
              Contactez notre support technique.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentFailedPage;