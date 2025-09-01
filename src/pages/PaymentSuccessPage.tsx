import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Download, Eye } from 'lucide-react';
import { useKonnectPayments } from '@/hooks/useKonnectPayments';

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkPaymentStatus } = useKonnectPayments();
  const [verifying, setVerifying] = useState(true);
  const [paymentDetails, setPaymentDetails] = useState<any>(null);

  const invoiceId = searchParams.get('invoice');
  const paymentRef = searchParams.get('payment_ref');

  useEffect(() => {
    // Vérifier automatiquement le statut du paiement si payment_ref est présent
    if (paymentRef) {
      const verifyPayment = async () => {
        try {
          const result = await checkPaymentStatus(paymentRef);
          setPaymentDetails(result);
        } catch (error) {
          process.env.NODE_ENV !== "production" && console.error('Erreur vérification:', error);
        } finally {
          setVerifying(false);
        }
      };

      verifyPayment();
    } else {
      setVerifying(false);
    }
  }, [paymentRef, checkPaymentStatus]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
            <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-400">
            Paiement réussi !
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {verifying ? (
            <div className="text-center">
              <p className="text-muted-foreground">Vérification du paiement en cours...</p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <p className="text-muted-foreground">
                  Votre paiement a été traité avec succès.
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

              {paymentDetails && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                    Détails du paiement
                  </h3>
                  <div className="space-y-1 text-sm">
                    <p>Statut: <span className="font-semibold capitalize">{paymentDetails.status}</span></p>
                    {paymentDetails.payment?.amount && (
                      <p>Montant: <span className="font-semibold">{(paymentDetails.payment.amount / 1000).toFixed(3)} TND</span></p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3">
                <Button 
                  onClick={() => navigate('/invoices')} 
                  className="w-full"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Voir mes factures
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/dashboard')}
                  className="w-full"
                >
                  Retour au tableau de bord
                </Button>
              </div>

              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Un reçu de paiement vous sera envoyé par email.
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccessPage;