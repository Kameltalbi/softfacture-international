import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarIcon, Receipt, FileText, DollarSign, AlertCircle } from 'lucide-react';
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

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  total: number;
  selected?: boolean;
}

interface Invoice {
  id: string;
  number: string;
  clientName: string;
  clientId: string;
  date: string;
  total: number;
  items: LineItem[];
}

interface CreateAvoirFinancierModalProps {
  onSave: (data: any) => void;
  onCancel: () => void;
}

export function CreateAvoirFinancierModal({ onSave, onCancel }: CreateAvoirFinancierModalProps) {
  const { profile } = useAuth();
  const { currency } = useCurrency();
  const { generateCreditNoteNumber } = useCreditNoteNumber();
  
  // Fields
  const [number, setNumber] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [partialQuantities, setPartialQuantities] = useState<{[key: string]: number}>({});
  const [reason, setReason] = useState('');
  const [selectedClientIdForInvoice, setSelectedClientIdForInvoice] = useState('');
  
  // Data loading
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<{id: string, name: string, company?: string}[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.organization_id) {
      Promise.all([
        fetchInvoicesAndClients(),
        generateCreditNoteNumber().then(setNumber)
      ]);
    }
  }, [profile?.organization_id]);

  const fetchInvoicesAndClients = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      // Fetch clients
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

      // Fetch invoices with their items
      const { data: invoicesData, error: invoicesError } = await supabase
        .from('invoices')
        .select(`
          id,
          invoice_number,
          client_id,
          date,
          total_amount,
          clients!inner(id, name, company),
          invoice_items(
            id,
            description,
            quantity,
            unit_price,
            tax_rate,
            total_price
          )
        `)
        .eq('organization_id', profile.organization_id)
        .not('status', 'in', '("paid", "cancelled")')
        .not('est_annulee', 'eq', true)
        .order('date', { ascending: false });

      if (invoicesError) throw invoicesError;

      const processedInvoices = (invoicesData || []).map(invoice => ({
        id: invoice.id,
        number: invoice.invoice_number || '',
        clientName: invoice.clients?.name || invoice.clients?.company || 'Client inconnu',
        clientId: invoice.client_id,
        date: invoice.date,
        total: invoice.total_amount || 0,
        items: (invoice.invoice_items || []).map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          vatRate: item.tax_rate,
          total: item.total_price
        }))
      }));

      setInvoices(processedInvoices);
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données nécessaires.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClientForInvoiceSelection = (clientId: string) => {
    setSelectedClientIdForInvoice(clientId);
    setSelectedInvoice(null);
    setSelectedItems([]);
    setPartialQuantities({});
  };

  const handleInvoiceSelection = (invoiceId: string) => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    setSelectedInvoice(invoice || null);
    setSelectedItems([]);
    setPartialQuantities({});
  };

  const handleItemSelection = (itemId: string, checked: boolean) => {
    if (checked) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
      setPartialQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[itemId];
        return newQuantities;
      });
    }
  };

  const updatePartialQuantity = (itemId: string, quantity: number) => {
    setPartialQuantities(prev => ({
      ...prev,
      [itemId]: quantity
    }));
  };

  const calculateTotal = () => {
    if (!selectedInvoice) return 0;

    return selectedItems.reduce((total, itemId) => {
      const item = selectedInvoice.items.find(i => i.id === itemId);
      if (!item) return total;

      const quantity = partialQuantities[itemId] || item.quantity;
      const itemTotal = quantity * item.unitPrice;
      return total + itemTotal;
    }, 0);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: currency.code
    }).format(amount);
  };

  const handleSubmit = () => {
    // Validation
    if (!selectedInvoice) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner une facture.",
        variant: "destructive",
      });
      return;
    }

    if (selectedItems.length === 0) {
      toast({
        title: "Erreur", 
        description: "Veuillez sélectionner au moins un article.",
        variant: "destructive",
      });
      return;
    }

    const items = selectedItems.map(itemId => {
      const originalItem = selectedInvoice.items.find(i => i.id === itemId);
      if (!originalItem) return null;

      const quantity = partialQuantities[itemId] || originalItem.quantity;
      return {
        description: originalItem.description,
        quantity: quantity,
        unitPrice: originalItem.unitPrice,
        vatRate: originalItem.vatRate,
        total: quantity * originalItem.unitPrice
      };
    }).filter(Boolean);

    const data = {
      type: 'facture_liee',
      number,
      date: format(date, 'yyyy-MM-dd'),
      clientId: selectedInvoice.clientId,
      invoiceId: selectedInvoice.id,
      amount: calculateTotal(),
      notes: reason,
      items
    };

    onSave(data);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl border border-red-200 p-6 space-y-6 max-h-[70vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center space-x-3 pb-4 border-b border-red-200">
        <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
          <Receipt className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-red-900">Avoir Financier</h3>
          <p className="text-sm text-red-700">Lié à une facture existante</p>
        </div>
      </div>

      {/* Common Fields */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="number" className="text-red-900">Numéro d'avoir</Label>
          <Input
            id="number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="bg-white/70 border-red-200"
            placeholder="AV-2024-001"
          />
        </div>
        
        <div className="space-y-2">
          <Label className="text-red-900">Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal bg-white/70 border-red-200",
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

      {/* Client and Invoice Selection */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-red-900">Client</Label>
          <Select value={selectedClientIdForInvoice} onValueChange={handleClientForInvoiceSelection}>
            <SelectTrigger className="bg-white/70 border-red-200">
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

        <div className="space-y-2">
          <Label className="text-red-900">Facture</Label>
          <Select 
            value={selectedInvoice?.id || ''} 
            onValueChange={handleInvoiceSelection}
            disabled={!selectedClientIdForInvoice}
          >
            <SelectTrigger className="bg-white/70 border-red-200">
              <SelectValue placeholder="Sélectionner une facture" />
            </SelectTrigger>
            <SelectContent>
              {invoices
                .filter(invoice => invoice.clientId === selectedClientIdForInvoice)
                .map((invoice) => (
                  <SelectItem key={invoice.id} value={invoice.id}>
                    {invoice.number} - {formatCurrency(invoice.total)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Items Selection */}
      {selectedInvoice && (
        <Card className="bg-white/50 border-red-200">
          <CardHeader>
            <CardTitle className="text-red-900 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Articles de la facture {selectedInvoice.number}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Qté facturée</TableHead>
                  <TableHead>Qté avoir</TableHead>
                  <TableHead>Prix unitaire</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedInvoice.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedItems.includes(item.id)}
                        onCheckedChange={(checked) => 
                          handleItemSelection(item.id, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell>{item.description}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max={item.quantity}
                        value={partialQuantities[item.id] || item.quantity}
                        onChange={(e) => updatePartialQuantity(item.id, Number(e.target.value))}
                        disabled={!selectedItems.includes(item.id)}
                        className="w-20 bg-white/70 border-red-200"
                      />
                    </TableCell>
                    <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                    <TableCell>{item.vatRate}%</TableCell>
                    <TableCell>
                      {formatCurrency(
                        (partialQuantities[item.id] || item.quantity) * item.unitPrice
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Reason */}
      <div className="space-y-2">
        <Label htmlFor="reason" className="text-red-900">Motif de l'avoir</Label>
        <Textarea
          id="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="bg-white/70 border-red-200"
          placeholder="Retour produit, erreur de facturation..."
          rows={3}
        />
      </div>

      {/* Total */}
      {selectedItems.length > 0 && (
        <Card className="bg-red-100/50 border-red-300">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-red-900 flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Total de l'avoir:
              </span>
              <span className="text-2xl font-bold text-red-700">
                -{formatCurrency(calculateTotal())}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-red-200">
        <Button variant="outline" onClick={onCancel} className="border-red-200 text-red-700 hover:bg-red-50">
          Annuler
        </Button>
        <Button 
          onClick={handleSubmit} 
          className="bg-red-600 hover:bg-red-700 text-white"
          disabled={selectedItems.length === 0}
        >
          Créer l'avoir financier
        </Button>
      </div>
    </div>
  );
}