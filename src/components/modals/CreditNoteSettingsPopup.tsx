import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Settings } from 'lucide-react';
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { useCurrencies } from '@/hooks/useCurrencies';
import { useCurrency } from '@/contexts/CurrencyContext';

interface CreditNoteSettings {
  useVat: boolean;
  customTaxesUsed: string[];
  currencyId: string | null;
  useDiscount: boolean;
  salesChannel: string;
}

interface CreditNoteSettingsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (settings: CreditNoteSettings) => void;
  currentSettings: CreditNoteSettings;
}

export function CreditNoteSettingsPopup({ 
  isOpen, 
  onClose, 
  onApply, 
  currentSettings
}: CreditNoteSettingsPopupProps) {
  const { customTaxes } = useCustomTaxes();
  const { currencies } = useCurrencies();
  const { currency } = useCurrency();
  
  const [settings, setSettings] = useState<CreditNoteSettings>({
    useVat: true,
    customTaxesUsed: [],
    currencyId: null,
    useDiscount: true,
    salesChannel: 'direct'
  });

  useEffect(() => {
    if (isOpen) {
      console.log('🔍 CreditNoteSettingsPopup - Loading settings:', {
        currentSettings,
        isOpen
      });
      
      setSettings({
        useVat: currentSettings.useVat ?? true,
        customTaxesUsed: currentSettings.customTaxesUsed || [],
        currencyId: currentSettings.currencyId || null,
        useDiscount: currentSettings.useDiscount ?? true,
        salesChannel: currentSettings.salesChannel || 'direct'
      });
      
      console.log('🔍 CreditNoteSettingsPopup - Settings loaded:', {
        useVat: currentSettings.useVat ?? true,
        customTaxesUsed: currentSettings.customTaxesUsed || [],
        currencyId: currentSettings.currencyId || null,
        useDiscount: currentSettings.useDiscount ?? true,
        salesChannel: currentSettings.salesChannel || 'direct'
      });
    }
  }, [currentSettings, isOpen]);

  const handleCustomTaxToggle = (taxId: string, enabled: boolean) => {
    setSettings(prev => ({
      ...prev,
      customTaxesUsed: enabled 
        ? [...prev.customTaxesUsed, taxId]
        : prev.customTaxesUsed.filter(id => id !== taxId)
    }));
  };

  const handleApply = () => {
    console.log('🔍 CreditNoteSettingsPopup - Applying settings:', settings);
    onApply(settings);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Paramètres de l'avoir
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* TVA */}
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="use-vat" className="text-sm font-medium">
                Utiliser la TVA
              </Label>
              <p className="text-xs text-muted-foreground">
                Inclure la TVA dans les calculs
              </p>
            </div>
            <Switch
              id="use-vat"
              checked={settings.useVat}
              onCheckedChange={(checked) => setSettings(prev => ({ ...prev, useVat: checked }))}
            />
          </div>

          {/* Devise */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Devise</Label>
            <Select 
              value={settings.currencyId || 'default'} 
              onValueChange={(value) => setSettings(prev => ({ ...prev, currencyId: value === 'default' ? null : value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une devise" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Devise par défaut</SelectItem>
                {currencies.map((currency) => (
                  <SelectItem key={currency.id} value={currency.id}>
                    {currency.code} - {currency.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Remise */}
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="use-discount" className="text-sm font-medium">
                Remise
              </Label>
              <p className="text-xs text-muted-foreground">
                Appliquer une remise
              </p>
            </div>
            <Switch
              id="use-discount"
              checked={settings.useDiscount}
              onCheckedChange={(checked) => setSettings(prev => ({ ...prev, useDiscount: checked }))}
            />
          </div>

          {/* Canal de vente */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Canal de vente</Label>
            <Select 
              value={settings.salesChannel} 
              onValueChange={(value) => setSettings(prev => ({ ...prev, salesChannel: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un canal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="direct">Vente directe</SelectItem>
                <SelectItem value="online">En ligne</SelectItem>
                <SelectItem value="retail">Magasin</SelectItem>
                <SelectItem value="wholesale">Grossiste</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Taxes personnalisées */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Taxes personnalisées</Label>
            <p className="text-xs text-muted-foreground mb-3">
              Sélectionnez les taxes à appliquer
            </p>
            {customTaxes && customTaxes.length > 0 ? (
              <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-3">
                {customTaxes
                  .filter(tax => tax.active && (tax.applicable_documents.includes('credit_notes') || tax.applicable_documents.includes('invoice')))
                  .map((tax) => (
                    <div key={tax.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`tax-${tax.id}`}
                        checked={settings.customTaxesUsed.includes(tax.id)}
                        onCheckedChange={(checked) => handleCustomTaxToggle(tax.id, !!checked)}
                      />
                      <Label 
                        htmlFor={`tax-${tax.id}`} 
                        className="text-sm cursor-pointer flex-1"
                      >
                        {tax.name} ({tax.type === 'percentage' ? `${tax.value}%` : `${tax.value} ${tax.currency_id ? 'devise' : currency.code}`})
                      </Label>
                    </div>
                  ))}
                {customTaxes.filter(tax => tax.active && tax.applicable_documents.includes('credit_notes')).length === 0 && (
                  <p className="text-sm text-muted-foreground italic">
                    Aucune taxe personnalisée disponible pour les avoirs.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Aucune taxe personnalisée configurée.
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleApply}>
            Appliquer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}