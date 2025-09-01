import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import { RefreshCw, CreditCard, Building, Banknote } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useKonnectPayments } from '@/hooks/useKonnectPayments';
import { useSimplePricing } from '@/hooks/useSimplePricing';

// Import des nouveaux composants
import { PersonalInfoForm } from '@/components/checkout/PersonalInfoForm';
import { PlanSelector } from '@/components/checkout/PlanSelector';
import { PaymentMethodSelector } from '@/components/checkout/PaymentMethodSelector';
import { CheckoutSummary } from '@/components/checkout/CheckoutSummary';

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

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading, signUp } = useAuth();
  const { initiatePayment, loading: konnectLoading } = useKonnectPayments();
  
  // Récupérer les données du plan sélectionné depuis la page de tarification
  const selectedPlanData = location.state?.selectedPlanData;

  // Hook pour la tarification simple
  const { 
    pricingConfig, 
    selectedPeriod, 
    setSelectedPeriod, 
    loading: pricingLoading,
    plans
  } = useSimplePricing();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CheckoutFormData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      companyName: '',
      plan: selectedPlanData?.name || plans[0]?.name || '',
      additionalUsers: 0,
      paymentMethod: 'card',
      confirmPayment: false
    }
  });

  // Pré-remplir les données si l'utilisateur est déjà connecté
  useEffect(() => {
    if (!authLoading && user) {
      form.setValue('email', user.email || '');
      form.setValue('firstName', user.user_metadata?.first_name || '');
      form.setValue('lastName', user.user_metadata?.last_name || '');
      form.setValue('companyName', user.user_metadata?.organization_name || '');
      form.setValue('phone', user.user_metadata?.organization_phone || '');
      
      toast({
        title: "Données pré-remplies",
        description: "Vos informations ont été automatiquement remplies. Vérifiez-les et choisissez votre plan.",
        duration: 3000
      });
    }
  }, [user, authLoading, form, toast]);

  const watchedAdditionalUsers = form.watch('additionalUsers');
  const selectedPlan = plans.find(p => p.name === form.watch('plan'));
  
  // Forcer la mise à jour du plan sélectionné quand la détection change
  useEffect(() => {
    if (plans.length > 0 && !form.getValues('plan')) {
      form.setValue('plan', plans[0].name);
    }
  }, [plans, form]);

  const calculateTotal = () => {
    if (!selectedPlan) return 0;
    const basePlan = selectedPlan.priceValue || 0;
    const additionalUsersCost = watchedAdditionalUsers * (selectedPlan.additionalUserPrice || 0);
    return basePlan + additionalUsersCost;
  };

  const formatPrice = (amount: number) => {
    if (!selectedPlan || isNaN(amount)) return '0';
    const symbol = selectedPlan.symbol || 'د.ت';
    const currency = selectedPlan.currency || 'TND';
    
    if (currency === 'TND') {
      return `${amount} ${symbol}`;
    } else if (currency === 'USD') {
      return `${symbol}${amount}`;
    }
    
    return `${amount} ${symbol}`;
  };

  // Méthodes de paiement pour la Tunisie
  const paymentMethods: Array<{
    id: string;
    title: string;
    description: string;
    icon: React.ComponentType<any>;
    details: string[];
    popular?: boolean;
    color: string;
  }> = [
    {
      id: 'card',
      title: 'Paiement par carte',
      description: 'Paiement sécurisé en ligne',
      icon: CreditCard,
      details: [],
      popular: true,
      color: 'border-blue-500 bg-blue-50'
    },
    {
      id: 'bank_transfer',
      title: 'Virement bancaire',
      description: 'Paiement par transfert bancaire',
      icon: Building,
      details: [
        'RIB: TN59 10 810 0000000000000000',
        'Banque: ATTIJARI BANK',
        'SWIFT: BSTUTNTT',
        'Bénéficiaire: ABC Archibat'
      ],
      popular: false,
      color: 'border-green-500 bg-green-50'
    },
    {
      id: 'check',
      title: 'Paiement physique',
      description: 'Chèque ou espèces',
      icon: Banknote,
      details: [
        'Paiement par chèque à nos bureaux',
        'Paiement en espèces',
        'Reçu immédiat',
        'Adresse: 3 Rue Einstein, 2036 La Soukra, Tunisie'
      ],
      popular: false,
      color: 'border-orange-500 bg-orange-50'
    }
  ];

  // Loading state
  if (pricingLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#33a852]/5 to-background flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span>Chargement des tarifs...</span>
        </div>
      </div>
    );
  }

  const onSubmit = async (formData: CheckoutFormData) => {
    if (!formData.confirmPayment) {
      toast({
        title: "Confirmation requise",
        description: "Veuillez accepter les conditions de paiement",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Si l'utilisateur est déjà connecté, procéder directement au paiement
      if (user) {
        console.log('🔄 Utilisateur déjà connecté, procédure de paiement pour:', user.email);
        
        if (formData.paymentMethod === 'card') {
          const total = calculateTotal();
          const paymentData = {
            invoiceId: `SUB-${Date.now()}-${user.id}`,
            amount: total,
            clientEmail: user.email || formData.email,
            clientPhone: formData.phone,
            clientName: `${formData.firstName} ${formData.lastName}`
          };
          
          try {
            await initiatePayment(paymentData);
            return;
          } catch (paymentError) {
            console.error('Erreur paiement:', paymentError);
            toast({
              title: "Erreur de paiement",
              description: "Impossible d'initier le paiement. Veuillez réessayer.",
              variant: "destructive"
            });
            return;
          }
        } else {
          toast({
            title: "Commande enregistrée !",
            description: `Votre commande a été enregistrée. Procédez au paiement par ${formData.paymentMethod === 'bank_transfer' ? 'virement bancaire' : 'paiement physique'}.`,
            duration: 5000
          });
          
          navigate('/dashboard');
        }
        
        return;
      }

      // Si l'utilisateur n'est pas connecté, créer un nouveau compte
      console.log('👤 Création d\'un nouveau compte pour:', formData.email);
      
      const result = await signUp(
        formData.email,
        formData.password,
        formData.firstName,
        formData.lastName,
        formData.companyName,
        {
          phone: formData.phone,
          plan: selectedPlan?.name === 'Plan Essentiel' ? 'essential' : 
                selectedPlan?.name === 'Plan Pro' ? 'pro' : 'essential',
          is_active: false
        }
      );
      
      if (result.error) {
        if (result.error.message.includes('User already registered') || result.error.message.includes('already registered')) {
          toast({
            title: "Compte existant détecté",
            description: "Un compte existe déjà avec cet email. Redirection vers la connexion...",
            variant: "destructive"
          });
          setTimeout(() => {
            navigate('/auth', { 
              state: { 
                email: formData.email,
                selectedPlanData,
                redirectTo: '/checkout'
              }
            });
          }, 2000);
          return;
        }
        
        toast({
          title: "Erreur lors de la création du compte",
          description: result.error.message,
          variant: "destructive"
        });
        return;
      }

      // Après création du compte, procéder au paiement
      if (formData.paymentMethod === 'card') {
        const total = calculateTotal();
        const paymentData = {
          invoiceId: `SUB-${Date.now()}`,
          amount: total,
          clientEmail: formData.email,
          clientPhone: formData.phone,
          clientName: `${formData.firstName} ${formData.lastName}`
        };
        
        try {
          await initiatePayment(paymentData);
          return;
        } catch (paymentError) {
          console.error('Erreur paiement:', paymentError);
          toast({
            title: "Erreur de paiement",
            description: "Impossible d'initier le paiement. Veuillez réessayer.",
            variant: "destructive"
          });
          return;
        }
      } else {
        toast({
          title: "Compte créé avec succès !",
          description: `Votre compte a été créé. Procédez au paiement par ${formData.paymentMethod === 'bank_transfer' ? 'virement bancaire' : 'paiement physique'}.`,
          duration: 5000
        });
        
        navigate('/dashboard');
      }

    } catch (error) {
      console.error('Erreur:', error);
      toast({
        title: "Erreur",
        description: "Une erreur est survenue. Veuillez réessayer.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#33a852]/5 via-white to-[#4284f3]/5">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {user ? 'Finaliser votre abonnement' : 'Finaliser votre inscription'}
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {user 
                ? 'Choisissez votre plan et procédez au paiement' 
                : 'Complétez vos informations pour créer votre compte SoftFacture'
              }
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid lg:grid-cols-2 gap-8">
                
                {/* Colonne de gauche - Informations et Paiement */}
                <div className="space-y-6">
                  
                  {/* Section Informations personnelles */}
                  <PersonalInfoForm 
                    form={form}
                    user={user}
                    showPassword={showPassword}
                    setShowPassword={setShowPassword}
                  />

                  {/* Section Mode de paiement */}
                  <PaymentMethodSelector 
                    form={form}
                    paymentMethods={paymentMethods}
                  />
                </div>

                {/* Colonne de droite - Plan et Récapitulatif */}
                <div className="space-y-6">
                  
                  {/* Section Choix du plan */}
                  <PlanSelector 
                    form={form}
                    plans={plans}
                    selectedPlan={selectedPlan}
                    selectedPeriod={selectedPeriod}
                    setSelectedPeriod={setSelectedPeriod}
                    detectedCountry="TN"
                    watchedAdditionalUsers={watchedAdditionalUsers}
                    formatPrice={formatPrice}
                  />

                  {/* Récapitulatif */}
                  <CheckoutSummary 
                    selectedPlan={selectedPlan}
                    selectedPeriod={selectedPeriod}
                    watchedAdditionalUsers={watchedAdditionalUsers}
                    formatPrice={formatPrice}
                    calculateTotal={calculateTotal}
                    isSubmitting={isSubmitting}
                    konnectLoading={konnectLoading}
                    user={user}
                  />
                </div>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;