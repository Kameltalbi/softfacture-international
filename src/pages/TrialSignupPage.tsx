import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { trackTrialSignup } from '@/utils/analytics';

import { Eye, EyeOff, ArrowLeft } from 'lucide-react';

interface TrialSignupFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  organizationName: string;
  acceptTerms: boolean;
}

const TrialSignupPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { toast } = useToast();
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { trackFormSubmission } = useAnalytics();


  const form = useForm<TrialSignupFormData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone: '',
      organizationName: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (data: TrialSignupFormData) => {
    if (data.password !== data.confirmPassword) {
      toast({
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas",
        variant: "destructive",
      });
      return;
    }

    if (!data.acceptTerms) {
      toast({
        title: "Erreur",
        description: "Vous devez accepter les conditions d'utilisation",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await signUp(
        data.email,
        data.password,
        data.firstName,
        data.lastName,
        data.organizationName,
        { 
          organization_address: '',
          organization_email: data.email,
          organization_phone: data.phone,
          plan: 'free_trial', // Plan d'essai gratuit
          is_trial: true, // Marquer comme essai gratuit
        }
      );

      if (error) {
        toast({
          title: "Erreur",
          description: error.message || "Une erreur est survenue lors de l'inscription",
          variant: "destructive",
        });
      } else {
        // Track successful trial signup
        await trackTrialSignup(data.email, data.organizationName);
        trackFormSubmission('trial_signup', true, {
          email: data.email,
          organization_name: data.organizationName,
        });



        toast({
          title: "🎉 Inscription réussie !",
          description: "Votre compte a été créé avec succès. Vous pouvez maintenant vous connecter pour accéder à votre essai gratuit de 30 jours.",
        });
        // Rediriger vers la page de connexion après 2 secondes
        setTimeout(() => {
          navigate('/auth', {
            state: {
              message: "Votre compte a été créé ! Connectez-vous pour accéder à votre essai gratuit de 30 jours.",
              email: data.email // Pré-remplir l'email
            }
          });
        }, 2000);
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de l'inscription",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <Card className="bg-white shadow-2xl border-0">
          <CardHeader className="text-center space-y-4 pb-6">
            <div className="flex items-center justify-center mb-4">
              <button
                onClick={() => navigate('/')}
                className="absolute left-4 top-4 text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <img 
                src="/lovable-uploads/257fc436-0b10-4801-af4c-836ddfd1eeaa.png" 
                alt="Soft Facture Logo" 
                className="h-16 w-16 mx-auto"
              />
            </div>
            <CardTitle className="text-3xl font-bold text-gray-900">
              Commencer mon essai gratuit
            </CardTitle>
            <div className="space-y-2">
              <p className="text-lg text-gray-600">
                30 jours d'essai gratuit - Accès immédiat
              </p>
              <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
                <span>✅ Aucune carte bancaire</span>
                <span>✅ Accès complet</span>
                <span>✅ Annulation gratuite</span>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    rules={{ required: "Le prénom est obligatoire" }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Prénom *</FormLabel>
                        <FormControl>
                          <Input placeholder="Votre prénom" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="lastName"
                    rules={{ required: "Le nom est obligatoire" }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nom *</FormLabel>
                        <FormControl>
                          <Input placeholder="Votre nom" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  rules={{ 
                    required: "L'email est obligatoire",
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Format d'email invalide"
                    }
                  }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email professionnel *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="votre@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  rules={{ 
                    required: "Le numéro de téléphone est obligatoire",
                    pattern: {
                      value: /^[\+]?[0-9\s\-\(\)]{8,15}$/,
                      message: "Veuillez saisir un numéro de téléphone valide (8-15 chiffres)"
                    }
                  }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Téléphone *</FormLabel>
                      <FormControl>
                        <Input 
                          type="tel" 
                          placeholder="+216 12 345 678 ou 12345678" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="organizationName"
                  rules={{ required: "Le nom de l'entreprise est obligatoire" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom de l'entreprise *</FormLabel>
                      <FormControl>
                        <Input placeholder="Nom de votre entreprise" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  rules={{ 
                    required: "Le mot de passe est obligatoire",
                    minLength: {
                      value: 8,
                      message: "Le mot de passe doit contenir au moins 8 caractères"
                    }
                  }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mot de passe *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            type={showPassword ? "text" : "password"} 
                            placeholder="Votre mot de passe"
                            {...field} 
                          />
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="confirmPassword"
                  rules={{ 
                    required: "La confirmation du mot de passe est obligatoire",
                    validate: (value) => value === form.getValues('password') || "Les mots de passe ne correspondent pas"
                  }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirmer le mot de passe *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            type={showConfirmPassword ? "text" : "password"} 
                            placeholder="Confirmez votre mot de passe"
                            {...field} 
                          />
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="acceptTerms"
                  rules={{ 
                    required: "Vous devez accepter les conditions d'utilisation"
                  }}
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm">
                          J'accepte les{' '}
                          <a href="/cgu" className="text-blue-600 hover:underline">
                            conditions d'utilisation
                          </a>
                          {' '}et la{' '}
                          <a href="/privacy" className="text-blue-600 hover:underline">
                            politique de confidentialité
                          </a>
                        </FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 text-lg"
                >
                  Commencer mon essai gratuit
                </Button>

                <div className="text-center text-sm text-gray-500">
                  <p>Vous avez déjà un compte ?{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/auth')}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      Se connecter
                    </button>
                  </p>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TrialSignupPage; 