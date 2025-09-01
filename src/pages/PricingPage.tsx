import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/homepage/Header';
import { Footer } from '@/components/homepage/Footer';
import { Check, X, Users, Mail, Phone, MessageCircle, CreditCard, Building, FileText, Globe, RefreshCw } from 'lucide-react';
import { useSimplePricing } from '@/hooks/useSimplePricing';
import { BillingPeriodSelector } from '@/components/pricing/BillingPeriodSelector';
import { DynamicPricingCard } from '@/components/pricing/DynamicPricingCard';

const PricingPage = () => {
  const navigate = useNavigate();
  const {
    plans,
    selectedPeriod,
    setSelectedPeriod,
    loading,
    pricingConfig
  } = useSimplePricing();

  const handleSelectPlan = (plan: any) => {
    // Naviguer vers la page de checkout avec les informations du plan
    navigate('/checkout', { 
      state: { 
        selectedPlanData: {
          name: plan.name,
          period: selectedPeriod,
          currency: plan.currency,
          priceValue: plan.priceValue,
          symbol: plan.symbol,
          additionalUserPrice: plan.additionalUserPrice
        }
      }
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex items-center space-x-2">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span>Chargement des tarifs...</span>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#6A9C89]/10 to-background py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Des plans simples et transparents adaptés à vos besoins
          </h1>
          <p className="text-xl text-muted-foreground max-w-4xl mx-auto">
            Gérez facilement vos devis, factures, paiements, taxes et documents comptables avec une solution professionnelle.
          </p>
        </div>
      </section>

      {/* Sélecteur de période de facturation */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <BillingPeriodSelector
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
            currency={pricingConfig.plans[0]?.currency || 'TND'}
            symbol={pricingConfig.plans[0]?.symbol || 'د.ت'}
            isTunisia={true}
          />
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Nos abonnements</h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {plans.map((plan, index) => (
              <DynamicPricingCard
                key={index}
                plan={plan}
                selectedPeriod={selectedPeriod}
                onSelectPlan={handleSelectPlan}
                detectedRegion="Tunisie"
                isDetectionReliable={true}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="py-20 bg-[#F5F7F6]">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">🚀 Prêt à transformer votre facturation ?</h2>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Découvrez SoftFacture en action avec notre démo gratuite personnalisée. 
            Aucune inscription requise, testez toutes les fonctionnalités en conditions réelles.
          </p>
          <Button 
            size="lg"
            className="bg-[#6A9C89] hover:bg-[#5A8A75] px-8 py-3 text-lg"
            onClick={() => navigate('/demo')}
          >
            Demander une démo
          </Button>
        </div>
      </section>



      {/* FAQ Section */}
      <section className="py-20 bg-[#F5F7F6]">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Questions fréquentes</h2>
          <div className="max-w-3xl mx-auto space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Puis-je changer de plan à tout moment ?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Oui, vous pouvez changer de plan à tout moment. La différence sera calculée au prorata.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Y a-t-il des frais cachés ?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Non, nos tarifs sont transparents. Le prix affiché est le prix final, sans frais cachés.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Puis-je annuler mon abonnement ?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Oui, vous pouvez annuler votre abonnement à tout moment. Aucun engagement à long terme.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default PricingPage;