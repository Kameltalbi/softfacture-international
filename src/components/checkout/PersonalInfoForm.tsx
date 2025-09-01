import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Eye, EyeOff, Users } from 'lucide-react';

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

interface PersonalInfoFormProps {
  form: UseFormReturn<CheckoutFormData>;
  user: any;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
}

export const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  form,
  user,
  showPassword,
  setShowPassword
}) => {
  return (
    <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl shadow-lg border border-blue-100">
      <CardHeader className="border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-[#6A9C89] rounded-full flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-gray-900">
              {user ? 'Vérifier vos informations' : 'Informations personnelles'}
            </CardTitle>
            <p className="text-sm text-gray-600">
              {user ? 'Vérifiez et modifiez si nécessaire' : 'Vos coordonnées de contact'}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="grid md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="firstName"
            rules={{ required: "Le prénom est requis" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">Prénom *</FormLabel>
                <FormControl>
                  <Input placeholder="Votre prénom" {...field} className="h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="lastName"
            rules={{ required: "Le nom est requis" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">Nom *</FormLabel>
                <FormControl>
                  <Input placeholder="Votre nom" {...field} className="h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="email"
            rules={{ 
              required: "L'email est requis",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Adresse email invalide"
              }
            }}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">Email *</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="votre@email.com" {...field} className="h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="phone"
            rules={{ required: "Le téléphone est requis" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">Téléphone *</FormLabel>
                <FormControl>
                  <Input placeholder="+216 XX XXX XXX" {...field} className="h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {!user && (
          <FormField
            control={form.control}
            name="password"
            rules={{ 
              required: "Le mot de passe est requis",
              minLength: {
                value: 8,
                message: "Le mot de passe doit contenir au moins 8 caractères"
              }
            }}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">Mot de passe *</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••" 
                      {...field} 
                      className="h-12 pr-12" 
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-12 px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium">Nom de l'entreprise</FormLabel>
              <FormControl>
                <Input placeholder="Nom de votre entreprise" {...field} className="h-12" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
};