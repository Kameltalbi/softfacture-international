import React from 'react';
import { BookOpen, X, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';

interface DocumentationPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentationPopup: React.FC<DocumentationPopupProps> = ({
  isOpen,
  onClose
}) => {
  const navigate = useNavigate();

  const handleVisitDocumentation = () => {
    navigate('/documentation');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center space-x-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#6A9C89]/10">
              <BookOpen className="h-6 w-6 text-[#6A9C89]" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                Découvrez notre guide de prise en main !
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Nous avons remarqué que vous découvrez SoftFacture. Pour vous aider à tirer le meilleur parti de notre plateforme, nous avons préparé un guide complet de prise en main.
          </p>
          
          <div className="bg-[#6A9C89]/5 p-4 rounded-lg">
            <h4 className="font-semibold text-foreground mb-2">
              Ce que vous y trouverez :
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Configuration de votre organisation</li>
              <li>• Paramétrage des devises et taxes</li>
              <li>• Création de vos premiers produits et clients</li>
              <li>• Gestion des documents (devis, factures, avoirs)</li>
              <li>• Bonnes pratiques et conseils d'utilisation</li>
            </ul>
          </div>

          <div className="flex items-center justify-between space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Plus tard
            </Button>
            <Button
              onClick={handleVisitDocumentation}
              className="flex-1 bg-[#6A9C89] hover:bg-[#6A9C89]/90"
            >
              <BookOpen className="h-4 w-4 mr-2" />
              Consulter le guide
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>

        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Fermer</span>
        </button>
      </DialogContent>
    </Dialog>
  );
}; 