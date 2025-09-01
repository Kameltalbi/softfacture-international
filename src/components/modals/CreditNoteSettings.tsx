import React, { useState } from 'react';
import { Button } from '@/components/ui/button';

interface CreditNoteSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (settings: any) => void;
  currentSettings: any;
}

export function CreditNoteSettings({ 
  isOpen, 
  onClose, 
  onApply, 
  currentSettings 
}: CreditNoteSettingsProps) {
  const [testValue, setTestValue] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      
      <div className="relative bg-white p-8 rounded-lg shadow-xl max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold mb-6 text-center">Test Simple</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span>Test Toggle:</span>
            <button
              onClick={() => {
                console.log('Button clicked! Current value:', testValue);
                setTestValue(!testValue);
                console.log('New value:', !testValue);
              }}
              className={`w-12 h-6 rounded-full transition-colors ${
                testValue ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                testValue ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>
          
          <div className="text-center">
            <p>Valeur actuelle: <strong>{testValue ? 'VRAI' : 'FAUX'}</strong></p>
          </div>
          
          <div className="flex gap-3">
            <Button onClick={onClose} variant="outline" className="flex-1">
              Fermer
            </Button>
            <Button onClick={() => onApply({ testValue })} className="flex-1">
              Appliquer
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
