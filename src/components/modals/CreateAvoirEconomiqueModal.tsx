import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { CalendarIcon, Coins, DollarSign, User } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useCreditNoteNumber } from '@/hooks/useCreditNoteNumber';

interface CreateAvoirEconomiqueModalProps {
  onSave: (data: any) => void;
  onCancel: () => void;
}

export function CreateAvoirEconomiqueModal({ onSave, onCancel }: CreateAvoirEconomiqueModalProps) {
  const { profile } = useAuth();
  const { currency } = useCurrency();
  const { generateCreditNoteNumber } = useCreditNoteNumber();
  
  // Fields
  const [number, setNumber] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [selectedClientId, setSelectedClientId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('0');
  const [vatRate, setVatRate] = useState(19);
  const [notes, setNotes] = useState('');
  
  // Data loading
  const [clients, setClients] = useState<{id: string, name: string, company?: string}[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.organization_id) {
      Promise.all([
        fetchClients(),
        generateCreditNoteNumber().then(setNumber)
      ]);
    }
  }, [profile?.organization_id]);

  const fetchClients = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      const { data: clientsData, error: clientsError } = await supabase
        .from('clients')
        .select('id, name, company')
        .eq('organization_id', profile.organization_id)
        .eq('status', 'active');

      if (clientsError) throw clientsError;

      const clientsList = (clientsData || []).map(client => ({
        id: client.id,
        name: client.name,
        company: client.company
      }));

      setClients(clientsList);
    } catch (error) {
      console.error('Erreur lors du chargement des clients:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger la liste des clients.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: currency.code
    }).format(amount);
  };

  const calculateTotalWithTax = () => {
    const baseAmount = parseFloat(amount) || 0;
    const taxAmount = (baseAmount * vatRate) / 100;
    return baseAmount + taxAmount;
  };

  const handleSubmit = () => {
    // Validation
    if (!selectedClientId) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un client.",
        variant: "destructive",
      });
      return;
    }

    if (!description.trim()) {
      toast({
        title: "Erreur", 
        description: "Veuillez saisir une description.",
        variant: "destructive",
      });
      return;
    }

    const baseAmount = parseFloat(amount) || 0;
    if (baseAmount <= 0) {
      toast({
        title: "Erreur",
        description: "Le montant doit être supérieur à 0.",
        variant: "destructive",
      });
      return;
    }

    const items = [{
      description: description,
      quantity: 1,
      unitPrice: baseAmount,
      vatRate: vatRate,
      total: baseAmount
    }];

    const data = {
      type: 'economique',
      number,
      date: format(date, 'yyyy-MM-dd'),
      clientId: selectedClientId,
      amount: calculateTotalWithTax(),
      notes: notes,
      items
    };

    onSave(data);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border border-orange-200 p-6 space-y-6 max-h-[70vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center space-x-3 pb-4 border-b border-orange-200">
        <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center">
          <Coins className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-orange-900">Avoir Économique</h3>
          <p className="text-sm text-orange-700">Geste commercial indépendant</p>
        </div>
      </div>

      {/* Common Fields */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="number" className="text-orange-900">Numéro d'avoir</Label>
          <Input
            id="number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="bg-white/70 border-orange-200"
            placeholder="AV-2024-001"
          />
        </div>
        
        <div className="space-y-2">
          <Label className="text-orange-900">Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal bg-white/70 border-orange-200",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP", { locale: fr }) : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={date}
                onSelect={(newDate) => newDate && setDate(newDate)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Client Selection */}
      <div className="space-y-2">
        <Label className="text-orange-900 flex items-center gap-2">
          <User className="h-4 w-4" />
          Client
        </Label>
        <Select value={selectedClientId} onValueChange={setSelectedClientId}>
          <SelectTrigger className="bg-white/70 border-orange-200">
            <SelectValue placeholder="Sélectionner un client" />
          </SelectTrigger>
          <SelectContent>
            {clients.map((client) => (
              <SelectItem key={client.id} value={client.id}>
                {client.name} {client.company && `(${client.company})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description" className="text-orange-900">Description du geste commercial</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-white/70 border-orange-200"
          placeholder="Geste commercial, réduction exceptionnelle..."
          rows={3}
        />
      </div>

      {/* Amount and VAT */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount" className="text-orange-900">Montant HT</Label>
          <div className="relative">
            <Input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-white/70 border-orange-200 pr-12"
              placeholder="0.00"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-orange-600 text-sm">
              {currency.symbol}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-orange-900">Taux de TVA</Label>
          <Select value={vatRate.toString()} onValueChange={(value) => setVatRate(Number(value))}>
            <SelectTrigger className="bg-white/70 border-orange-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0% (Exonéré)</SelectItem>
              <SelectItem value="7">7% (Réduit)</SelectItem>
              <SelectItem value="19">19% (Normal)</SelectItem>
              <SelectItem value="20">20% (Standard)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Calculation Summary */}
      {parseFloat(amount) > 0 && (
        <Card className="bg-orange-100/50 border-orange-300">
          <CardContent className="pt-6 space-y-3">
            <div className="flex justify-between text-orange-800">
              <span>Montant HT:</span>
              <span>{formatCurrency(parseFloat(amount))}</span>
            </div>
            <div className="flex justify-between text-orange-800">
              <span>TVA ({vatRate}%):</span>
              <span>{formatCurrency((parseFloat(amount) * vatRate) / 100)}</span>
            </div>
            <div className="border-t border-orange-300 pt-3 flex justify-between font-bold text-orange-900">
              <span className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Total TTC de l'avoir:
              </span>
              <span className="text-xl text-orange-700">
                -{formatCurrency(calculateTotalWithTax())}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes" className="text-orange-900">Notes internes (optionnel)</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="bg-white/70 border-orange-200"
          placeholder="Notes internes pour votre équipe..."
          rows={2}
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-orange-200">
        <Button variant="outline" onClick={onCancel} className="border-orange-200 text-orange-700 hover:bg-orange-50">
          Annuler
        </Button>
        <Button 
          onClick={handleSubmit} 
          className="bg-orange-600 hover:bg-orange-700 text-white"
          disabled={!selectedClientId || !description.trim() || parseFloat(amount) <= 0}
        >
          Créer l'avoir économique
        </Button>
      </div>
    </div>
  );
}