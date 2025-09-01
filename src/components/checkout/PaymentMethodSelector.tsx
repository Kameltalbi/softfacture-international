import React, { useState } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FormField, FormItem, FormLabel, FormControl } from '@/components/ui/form';
import { CreditCard, Building, Banknote, Check, Zap, ChevronDown, ChevronRight } from 'lucide-react';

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

interface PaymentMethod {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  details: string[];
  popular?: boolean;
  color: string;
}

interface PaymentMethodSelectorProps {
  form: UseFormReturn<CheckoutFormData>;
  paymentMethods: PaymentMethod[];
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  form,
  paymentMethods
}) => {
  const [expandedMethod, setExpandedMethod] = useState<string | null>('card');
  const selectedMethod = form.watch('paymentMethod');

  return (
    <Card className="bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl shadow-lg border border-violet-100">
      <CardHeader className="border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-gray-900">
              Mode de paiement
            </CardTitle>
            <p className="text-sm text-gray-600">Choisissez votre méthode de paiement</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <FormField
          control={form.control}
          name="paymentMethod"
          render={({ field }) => (
            <FormItem>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="space-y-3"
              >
                {paymentMethods.map((method) => {
                  const IconComponent = method.icon;
                  const isSelected = field.value === method.id;
                  const isExpanded = expandedMethod === method.id;
                  
                  return (
                    <div key={method.id} className="space-y-2">
                      <Label
                        htmlFor={method.id}
                        className={`cursor-pointer rounded-xl border-2 p-4 hover:shadow-md transition-all duration-300 flex items-center justify-between ${
                          isSelected 
                            ? `${method.color} shadow-md border-blue-500` 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => {
                          setExpandedMethod(isExpanded ? null : method.id);
                        }}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            isSelected ? 'bg-blue-600' : 'bg-gray-100'
                          }`}>
                            <IconComponent className={`w-5 h-5 ${
                              isSelected ? 'text-white' : 'text-gray-600'
                            }`} />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3 className="text-base font-semibold">{method.title}</h3>
                              {method.popular && (
                                <div className="inline-flex items-center bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                                  <Zap className="w-3 h-3 mr-1" />
                                  Recommandé
                                </div>
                              )}
                            </div>
                            <p className="text-sm text-gray-600">{method.description}</p>
                          </div>
                          <RadioGroupItem value={method.id} id={method.id} className="sr-only" />
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {method.id === 'card' && (
                            <div className="flex items-center space-x-1 mr-2">
                              <div className="w-6 h-4 bg-gradient-to-b from-blue-500 to-green-500 rounded flex items-center justify-center">
                                <span className="text-white text-xs font-bold">CB</span>
                              </div>
                              <div className="w-6 h-4 bg-blue-600 rounded flex items-center justify-center">
                                <span className="text-white text-xs font-bold">VISA</span>
                              </div>
                            </div>
                          )}
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      </Label>
                      
                      {isExpanded && method.details.length > 0 && (
                        <div className="ml-14 mr-4 p-4 bg-gray-50 rounded-lg border-l-4 border-blue-200">
                          <ul className="text-sm text-gray-600 space-y-2">
                            {method.details.map((detail, idx) => (
                              <li key={idx} className="flex items-start space-x-2">
                                <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>{detail}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </RadioGroup>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPayment"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 pt-4 border-t">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel className="text-sm">
                  Je confirme que j'accepte les conditions de paiement et les termes d'utilisation
                </FormLabel>
              </div>
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
};