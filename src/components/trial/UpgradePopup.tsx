import { Crown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';

interface UpgradePopupProps {
  isOpen: boolean;
  onClose: () => void;
  feature: string;
}

export const UpgradePopup = ({ isOpen, onClose, feature }: UpgradePopupProps) => {
  const navigate = useNavigate();

  const handleUpgrade = () => {
    navigate('/pricing');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            <span>Fonctionnalité Premium</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-gray-600">
            <strong>{feature}</strong> est disponible dans les plans Essential et Pro.
          </p>
          
          <div className="bg-gradient-to-r from-[#6A9C89]/10 to-[#5A8A75]/10 p-4 rounded-lg border border-[#6A9C89]/20">
            <h4 className="font-semibold text-[#6A9C89] mb-2">Débloquez cette fonctionnalité :</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>✓ Accès illimité à toutes les fonctionnalités</li>
              <li>✓ Support prioritaire</li>
              <li>✓ Sauvegardes automatiques</li>
              <li>✓ Templates personnalisés</li>
            </ul>
          </div>
          
          <div className="flex space-x-3">
            <Button
              onClick={handleUpgrade}
              className="flex-1 bg-[#6A9C89] hover:bg-[#5A8A75] text-white"
            >
              Upgrader maintenant
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Plus tard
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};