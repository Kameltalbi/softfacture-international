import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PromoCodeValidation {
  valid: boolean;
  discount_type: string | null;
  discount_value: number | null;
  message: string;
}

interface PromoCodeDiscount {
  type: 'percentage' | 'fixed';
  value: number;
  applied: boolean;
}

export const usePromoCodes = () => {
  const [loading, setLoading] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeDiscount | null>(null);
  const { toast } = useToast();

  const validatePromoCode = async (code: string, plan?: string): Promise<PromoCodeValidation | null> => {
    if (!code.trim()) {
      return null;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('validate_promo_code', {
        p_code: code.trim(),
        p_plan: plan
      });

      if (error) throw error;

      const validation = data?.[0] as PromoCodeValidation;
      return validation;
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Error validating promo code:', error);
      toast({
        title: "Erreur",
        description: "Impossible de valider le code promo",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const applyPromoCode = async (code: string, plan?: string): Promise<boolean> => {
    const validation = await validatePromoCode(code, plan);
    
    if (!validation) {
      return false;
    }

    if (!validation.valid) {
      toast({
        title: "Code invalide",
        description: validation.message,
        variant: "destructive"
      });
      return false;
    }

    // Apply the discount
    setAppliedPromo({
      type: validation.discount_type as 'percentage' | 'fixed',
      value: validation.discount_value!,
      applied: true
    });

    toast({
      title: "Code appliqué !",
      description: validation.message,
      variant: "default"
    });

    return true;
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
    toast({
      title: "Code retiré",
      description: "Le code promo a été retiré",
      variant: "default"
    });
  };

  const calculateDiscount = (originalPrice: number): number => {
    if (!appliedPromo) return 0;

    if (appliedPromo.type === 'percentage') {
      return (originalPrice * appliedPromo.value) / 100;
    } else {
      return Math.min(appliedPromo.value, originalPrice); // Don't exceed original price
    }
  };

  const calculateFinalPrice = (originalPrice: number): number => {
    const discount = calculateDiscount(originalPrice);
    return Math.max(0, originalPrice - discount); // Don't go below 0
  };

  const markPromoCodeAsUsed = async (code: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc('use_promo_code', {
        p_code: code.trim()
      });

      if (error) throw error;
      return data;
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Error marking promo code as used:', error);
      return false;
    }
  };

  return {
    loading,
    appliedPromo,
    validatePromoCode,
    applyPromoCode,
    removePromoCode,
    calculateDiscount,
    calculateFinalPrice,
    markPromoCodeAsUsed
  };
};