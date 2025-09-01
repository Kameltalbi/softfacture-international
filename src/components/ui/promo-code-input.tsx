import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tag, X, Loader2 } from 'lucide-react';
import { usePromoCodes } from '@/hooks/usePromoCodes';

interface PromoCodeInputProps {
  onDiscountApplied?: (discount: { type: 'percentage' | 'fixed'; value: number }) => void;
  onDiscountRemoved?: () => void;
  plan?: string;
  className?: string;
}

export const PromoCodeInput = ({ 
  onDiscountApplied, 
  onDiscountRemoved, 
  plan,
  className 
}: PromoCodeInputProps) => {
  const [promoCode, setPromoCode] = useState('');
  const { 
    loading, 
    appliedPromo, 
    applyPromoCode, 
    removePromoCode 
  } = usePromoCodes();

  const handleApplyPromo = async () => {
    const success = await applyPromoCode(promoCode, plan);
    if (success && appliedPromo) {
      onDiscountApplied?.(appliedPromo);
      setPromoCode('');
    }
  };

  const handleRemovePromo = () => {
    removePromoCode();
    onDiscountRemoved?.();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleApplyPromo();
    }
  };

  return (
    <div className={className}>
      {appliedPromo ? (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-green-600" />
                <span className="font-medium">Code promo appliqué</span>
                <Badge variant="secondary">
                  {appliedPromo.type === 'percentage' 
                    ? `${appliedPromo.value}% de réduction`
                    : `${appliedPromo.value}€ de réduction`
                  }
                </Badge>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleRemovePromo}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex gap-2">
          <Input
            placeholder="Code promo"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            onKeyPress={handleKeyPress}
            className="font-mono"
          />
          <Button 
            onClick={handleApplyPromo}
            disabled={!promoCode.trim() || loading}
            variant="outline"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Tag className="h-4 w-4 mr-2" />
                Appliquer
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
};