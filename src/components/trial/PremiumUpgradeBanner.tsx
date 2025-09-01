import { Crown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { usePremiumBannerDisplay } from '@/hooks/usePremiumBannerDisplay';

export const PremiumUpgradeBanner = () => {
  const navigate = useNavigate();
  const { showBanner, dismissBanner } = usePremiumBannerDisplay();

  if (!showBanner) return null;

  const handleUpgrade = () => {
    navigate('/pricing');
  };

  const handleClose = () => {
    dismissBanner();
  };

  return (
    <div className="bg-gradient-to-r from-[#6A9C89] to-[#5A8A75] text-white border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center space-x-3">
            <Crown className="h-5 w-5 text-yellow-300" />
            <p className="text-sm font-medium">
              Profitez de toutes les fonctionnalités Premium — Passez en Essential ou Pro à tout moment
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              onClick={handleUpgrade}
              size="sm"
              className="bg-white text-[#6A9C89] hover:bg-gray-100 font-semibold"
            >
              Passer au plan supérieur
            </Button>
            <button
              onClick={handleClose}
              className="text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};