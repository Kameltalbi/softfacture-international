import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Calendar, RefreshCw } from 'lucide-react';

interface YearResetPopupProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isResetting: boolean;
  lastUsedYear: number | null;
  currentYear: number;
}

export function YearResetPopup({
  open,
  onConfirm,
  onCancel,
  isResetting,
  lastUsedYear,
  currentYear
}: YearResetPopupProps) {
  return (
    <Dialog open={open} onOpenChange={() => !isResetting && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-blue-600" />
            Nouvelle année détectée
          </DialogTitle>
          <DialogDescription className="text-base">
            <div className="space-y-3">
              <p>
                Bienvenue en <strong>{currentYear}</strong> ! 
                {lastUsedYear && (
                  <span> La dernière année utilisée était <strong>{lastUsedYear}</strong>.</span>
                )}
              </p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="space-y-2">
                    <p className="font-medium text-blue-900">
                      Réinitialiser la numérotation des documents ?
                    </p>
                    <p className="text-sm text-blue-700">
                      Cette action va remettre tous les compteurs de numérotation à 1 pour la nouvelle année.
                      Les documents existants ne seront pas affectés.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-sm text-gray-700">
                  <strong>Exemple :</strong> Les nouvelles factures commenceront à partir de 
                  <code className="bg-white px-1 rounded text-sm">F{currentYear}-0001</code>
                </p>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
        
        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isResetting}
          >
            Plus tard
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isResetting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isResetting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Réinitialisation...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Réinitialiser la numérotation
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 