import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { CalendarIcon, Plus, Trash2, FileText, Receipt, DollarSign, Calendar, User, Settings } from 'lucide-react';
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
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { useCurrencies } from '@/hooks/useCurrencies';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { calculateCustomTaxes, calculateCreditNoteTaxes, getTotalCustomTaxAmount } from '@/utils/customTaxCalculations';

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

interface CreateAvoirModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
}

export function CreateAvoirModal({ open, onClose, onSave }: CreateAvoirModalProps) {
  const { profile } = useAuth();
  const { currency } = useCurrency();
  const { generateCreditNoteNumber } = useCreditNoteNumber();
  const { customTaxes } = useCustomTaxes();
  const { currencies } = useCurrencies();
  
  // Settings state
  const [useVat, setUseVat] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  const [selectedCustomTaxes, setSelectedCustomTaxes] = useState<string[]>([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // Type selection
  const [type, setType] = useState<'facture_liee' | 'economique'>('facture_liee');
  
  // Common fields
  const [number, setNumber] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [notes, setNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  
  // Avoir lié à facture
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [partialQuantities, setPartialQuantities] = useState<{[key: string]: number}>({});
  const [reason, setReason] = useState('');
  const [selectedClientIdForInvoice, setSelectedClientIdForInvoice] = useState('');
  
  // Avoir économique
  const [selectedClientId, setSelectedClientId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('0');
  const [vatRate, setVatRate] = useState(useVat ? 19 : 0);
  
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

  // Regenerate number when type changes
  useEffect(() => {
    if (profile?.organization_id) {
      console.log('🔄 Régénération du numéro pour type:', type);
      generateCreditNoteNumber().then((newNumber) => {
        console.log('📋 Nouveau numéro généré:', newNumber);
        setNumber(newNumber);
      });
    }
  }, [type, profile?.organization_id]);

  const fetchInvoicesAndClients = async () => {
    if (!profile?.organization_id) return;

    setLoading(true);
    try {
      // Récupérer les factures validées d'abord
      const { data: invoicesData, error: invoicesError } = await supabase
        .from('invoices')
        .select('id, invoice_number, date, total_amount, client_id')
        .eq('organization_id', profile.organization_id)
        .in('status', ['sent', 'paid'])
        .order('date', { ascending: false });

      if (invoicesError) {
        throw invoicesError;
      }

      // Récupérer les clients pour les factures
      const { data: clientsDataForInvoices, error: clientsForInvoicesError } = await supabase
        .from('clients')
        .select('id, name, company')
        .eq('organization_id', profile.organization_id);

      if (clientsForInvoicesError) {
        throw clientsForInvoicesError;
      }

      // Récupérer les items pour chaque facture
      const formattedInvoices: Invoice[] = [];
      
      if (invoicesData) {
        for (const invoice of invoicesData) {
          const { data: items, error: itemsError } = await supabase
            .from('invoice_items')
            .select('id, description, quantity, unit_price, tax_rate, total_price')
            .eq('invoice_id', invoice.id);

          if (!itemsError && items) {
            const client = clientsDataForInvoices?.find(c => c.id === invoice.client_id);
            
            formattedInvoices.push({
              id: invoice.id,
              number: invoice.invoice_number || '',
              clientId: invoice.client_id,
              clientName: client?.company || client?.name || 'Client inconnu',
              date: invoice.date || '',
              total: invoice.total_amount || 0,
              items: items.map(item => ({
                id: item.id,
                description: item.description,
                quantity: item.quantity || 0,
                unitPrice: item.unit_price || 0,
                vatRate: item.tax_rate || 0,
                total: item.total_price || 0,
                selected: false
              }))
            });
          }
        }
      }
      
      setInvoices(formattedInvoices);

      // Récupérer les clients actifs
      const { data: clientsData, error: clientsError } = await supabase
        .from('clients')
        .select('id, name, company')
        .eq('organization_id', profile.organization_id)
        .eq('status', 'active')
        .order('name');

      if (!clientsError && clientsData) {
        setClients(clientsData);
      }
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors du chargement des données:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClientForInvoiceSelection = (clientId: string) => {
    setSelectedClientIdForInvoice(clientId);
    // Reset invoice and items selection when client changes
    setSelectedInvoice(null);
    setSelectedItems([]);
    setPartialQuantities({});
  };

  const handleInvoiceSelection = (invoiceId: string) => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
      setSelectedInvoice(invoice);
      // Sélectionner tous les items par défaut
      const itemIds = invoice.items.map(item => item.id);
      setSelectedItems(itemIds);
      // Définir les quantités par défaut à la quantité complète de chaque item
      const initialQuantities: {[key: string]: number} = {};
      invoice.items.forEach(item => {
        initialQuantities[item.id] = item.quantity;
      });
      setPartialQuantities(initialQuantities);
      // Mettre à jour le client automatiquement
      setSelectedClientIdForInvoice(invoice.clientId);
    }
  };

  const handleItemSelection = (itemId: string, checked: boolean) => {
    if (checked) {
      setSelectedItems(prev => [...prev, itemId]);
      const item = selectedInvoice?.items.find(i => i.id === itemId);
      if (item) {
        setPartialQuantities(prev => ({ ...prev, [itemId]: item.quantity }));
      }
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
    setPartialQuantities(prev => ({ ...prev, [itemId]: quantity }));
  };

  const calculateTotal = () => {
    let subtotalHT = 0;
    
    if (type === 'facture_liee' && selectedInvoice) {
      subtotalHT = selectedItems.reduce((total, itemId) => {
        const item = selectedInvoice.items.find(i => i.id === itemId);
        const quantity = partialQuantities[itemId] || 0;
        return total + (item ? item.unitPrice * quantity : 0);
      }, 0);
    } else {
      subtotalHT = parseFloat(amount) || 0;
    }
    
    // Calculate VAT
    const totalVAT = useVat ? subtotalHT * (vatRate / 100) : 0;
    
    // Calculate custom taxes for credit notes (negative amounts)
    const selectedCustomTaxesList = customTaxes?.filter(tax => selectedCustomTaxes.includes(tax.id)) || [];
    const customTaxCalculations = calculateCreditNoteTaxes(subtotalHT, selectedCustomTaxesList, true);
    const totalCustomTaxes = getTotalCustomTaxAmount(customTaxCalculations);
    
    const totalTTC = subtotalHT + totalVAT + totalCustomTaxes;
    
    return { subtotalHT, totalVAT, totalCustomTaxes, totalTTC };
  };

  const handleSubmit = () => {
    // Debug logs
    console.log('🚀 Soumission avoir avec type:', type);
    console.log('📊 État actuel:', {
      type,
      selectedClientId,
      description,
      amount,
      selectedClientIdForInvoice,
      selectedInvoice,
      selectedItems
    });

    // Validation
    if (type === 'facture_liee') {
      if (!selectedClientIdForInvoice) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner un client.",
          variant: "destructive",
        });
        return;
      }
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
          description: "Veuillez sélectionner au moins une ligne à créditer.",
          variant: "destructive",
        });
        return;
      }
    } else {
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
          description: "Veuillez indiquer la description de l'avoir.",
          variant: "destructive",
        });
        return;
      }
      if (amount === '' || parseFloat(amount) <= 0) {
        toast({
          title: "Erreur",
          description: "Le montant doit être supérieur à zéro.",
          variant: "destructive",
        });
        return;
      }
    }

    const totals = calculateTotal();
    const currentSelectedClientId = type === 'facture_liee' ? selectedClientIdForInvoice : selectedClientId;
    const selectedClient = clients.find(c => c.id === currentSelectedClientId);
    
    const avoirData = {
      type,
      number,
      date: format(date, 'yyyy-MM-dd'),
      notes: type === 'facture_liee' ? reason : description,
      internalNotes,
      clientName: selectedClient?.company || selectedClient?.name || '',
      clientId: currentSelectedClientId,
      invoiceId: selectedInvoice?.id,
      invoiceNumber: selectedInvoice?.number,
      amount: totals.totalTTC,
      subtotal: totals.subtotalHT,
      tax_amount: totals.totalVAT,
      custom_taxes_used: selectedCustomTaxes,
      use_vat: useVat,
      currency_id: selectedCurrency,
      status: 'brouillon',
      items: type === 'facture_liee' 
        ? selectedItems.map(itemId => {
            const item = selectedInvoice!.items.find(i => i.id === itemId)!;
            const quantity = partialQuantities[itemId] || 0;
            return {
              ...item,
              quantity,
              vatRate: useVat ? item.vatRate : 0,
              total: item.unitPrice * quantity
            };
          })
        : [{
            id: 'custom-1',
            description,
            quantity: 1,
            unitPrice: parseFloat(amount),
            vatRate: useVat ? vatRate : 0,
            total: parseFloat(amount) || 0
          }]
    };

    console.log('📤 Données à envoyer:', avoirData);
    onSave(avoirData);
    onClose();
  };

  const formatCurrency = (amount: number) => {
    const selectedCurrencyData = selectedCurrency ? currencies.find(c => c.id === selectedCurrency) : null;
    const currencyCode = selectedCurrencyData?.code || currency.code;
    
    return amount.toLocaleString('fr-FR', { 
      style: 'currency', 
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex justify-between items-center">
            <DialogTitle className="text-2xl font-bold text-green-600">
              Créer un avoir
            </DialogTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowSettingsModal(true)}
              className="flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Paramètres
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Type Selection */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-background to-blue-25">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Type d'avoir
              </CardTitle>
            </CardHeader>
            <CardContent>
            <RadioGroup
              value={type}
              onValueChange={(value) => setType(value as 'facture_liee' | 'economique')}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Label htmlFor="facture_liee" className="cursor-pointer">
                <Card className={cn(
                  "border-2 transition-all duration-200 hover:shadow-md",
                  type === 'facture_liee' ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                )}>
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <RadioGroupItem value="facture_liee" id="facture_liee" className="mt-1" />
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span className="font-medium">Avoir lié à une facture</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Remboursement total ou partiel d'une facture déjà émise
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Label>

              <Label htmlFor="economique" className="cursor-pointer">
                <Card className={cn(
                  "border-2 transition-all duration-200 hover:shadow-md",
                  type === 'economique' ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                )}>
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <RadioGroupItem value="economique" id="economique" className="mt-1" />
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-emerald-600" />
                          <span className="font-medium">Avoir économique</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Remise commerciale ou régularisation sans lien direct
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Label>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Common Fields */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Informations générales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="number" className="flex items-center gap-2">
                  <Receipt className="h-4 w-4" />
                  Numéro d'avoir
                </Label>
                <Input
                  id="number"
                  value={number}
                  readOnly
                  className="bg-muted font-medium"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date d'émission
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, "PPP", { locale: fr }) : "Sélectionner une date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={date}
                      onSelect={(date) => date && setDate(date)}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Type-specific content */}
        {type === 'facture_liee' ? (
          <Card className="border-0 shadow-lg bg-gradient-to-br from-background to-blue-25">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Avoir lié à une facture
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Client Selection for Invoice */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Client concerné *
                </Label>
                {clients.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Aucun client trouvé</p>
                    <p className="text-sm">Veuillez d'abord créer des clients</p>
                  </div>
                ) : (
                  <Select value={selectedClientIdForInvoice} onValueChange={handleClientForInvoiceSelection}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Sélectionner un client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.company || client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Invoice Selection */}
              {selectedClientIdForInvoice && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Facture d'origine
                  </Label>
                  {(() => {
                    const clientInvoices = invoices.filter(inv => inv.clientId === selectedClientIdForInvoice);
                    
                    if (clientInvoices.length === 0) {
                      return (
                        <div className="text-center py-8 text-muted-foreground">
                          <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>Aucune facture éligible trouvée pour ce client</p>
                          <p className="text-sm">Seules les factures validées ou payées peuvent faire l'objet d'un avoir</p>
                        </div>
                      );
                    }

                    return (
                      <Select value={selectedInvoice?.id || ""} onValueChange={handleInvoiceSelection}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Sélectionner une facture" />
                        </SelectTrigger>
                        <SelectContent>
                          {clientInvoices.map((invoice) => (
                            <SelectItem key={invoice.id} value={invoice.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{invoice.number}</span>
                                <span className="text-sm text-muted-foreground">
                                  {new Date(invoice.date).toLocaleDateString('fr-FR')} • {formatCurrency(invoice.total)}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  })()}
                </div>
              )}

              {/* Reason */}
              <div className="space-y-2">
                <Label htmlFor="reason">Raison de l'avoir</Label>
                <Select onValueChange={setReason}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une raison" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="retour_produit">Retour produit défaillant</SelectItem>
                    <SelectItem value="erreur_facturation">Erreur de facturation</SelectItem>
                    <SelectItem value="geste_commercial">Geste commercial</SelectItem>
                    <SelectItem value="annulation_commande">Annulation de commande</SelectItem>
                    <SelectItem value="autre">Autre raison</SelectItem>
                  </SelectContent>
                </Select>
                {reason === 'autre' && (
                  <Textarea
                    placeholder="Précisez la raison..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-2"
                  />
                )}
              </div>

              {/* Invoice Items */}
              {selectedInvoice && (
                <Card className="border border-blue-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">
                      Facture {selectedInvoice.number}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Client: {selectedInvoice.clientName}</span>
                      <span>Date: {new Date(selectedInvoice.date).toLocaleDateString('fr-FR')}</span>
                      <span>Total: {formatCurrency(selectedInvoice.total)}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Label>Lignes à créditer :</Label>
                      <div className="space-y-3 max-h-60 overflow-y-auto">
                        {selectedInvoice.items.map((item) => (
                          <Card key={item.id} className={cn(
                            "border transition-all duration-200",
                            selectedItems.includes(item.id) ? "border-primary bg-primary/5" : "border-border"
                          )}>
                            <CardContent className="p-4">
                              <div className="flex items-start space-x-3">
                                <Checkbox
                                  checked={selectedItems.includes(item.id)}
                                  onCheckedChange={(checked) => 
                                    handleItemSelection(item.id, checked as boolean)
                                  }
                                  className="mt-1"
                                />
                                <div className="flex-1 space-y-2">
                                  <div className="flex justify-between">
                                    <span className="font-medium">{item.description}</span>
                                    <span className="text-muted-foreground">
                                      {formatCurrency(item.unitPrice)} × {item.quantity}
                                    </span>
                                  </div>
                                  
                                  {selectedItems.includes(item.id) && (
                                    <div className="flex items-center gap-4 pt-2 border-t">
                                      <div className="flex items-center gap-2">
                                        <Label className="text-sm">Qté à créditer:</Label>
                                        <Input
                                          type="number"
                                          value={partialQuantities[item.id] || 0}
                                          onChange={(e) => updatePartialQuantity(item.id, parseInt(e.target.value) || 0)}
                                          min={0}
                                          max={item.quantity}
                                          className="w-20 h-8"
                                        />
                                        <span className="text-sm text-muted-foreground">
                                          / {item.quantity}
                                        </span>
                                      </div>
                                      <div className="ml-auto">
                                        <Badge variant="outline">
                                          {formatCurrency(item.unitPrice * (partialQuantities[item.id] || 0))}
                                        </Badge>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-0 shadow-lg bg-gradient-to-br from-background to-emerald-25">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                Avoir économique
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Client Selection */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Client concerné *
                </Label>
                {clients.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Aucun client trouvé</p>
                    <p className="text-sm">Veuillez d'abord créer des clients</p>
                  </div>
                ) : (
                  <Select onValueChange={setSelectedClientId}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Sélectionner un client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.company || client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description / Objet *</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Geste commercial, remise exceptionnelle..."
                  className="h-11"
                />
              </div>

              {/* Amount and VAT */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Montant TTC *</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    className="h-11"
                  />
                </div>
                
                    {useVat && (
                      <div className="space-y-2">
                        <Label htmlFor="vatRate">Taux de TVA (%)</Label>
                        <Select onValueChange={(value) => setVatRate(parseFloat(value))}>
                          <SelectTrigger className="h-11">
                            <SelectValue placeholder={`${vatRate}%`} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">0% (Exonéré)</SelectItem>
                            <SelectItem value="7">7% (Taux réduit)</SelectItem>
                            <SelectItem value="13">13% (Taux intermédiaire)</SelectItem>
                            <SelectItem value="19">19% (Taux normal)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Internal Notes */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Notes internes (optionnel)</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Notes internes non visibles sur le PDF..."
              className="min-h-[80px]"
            />
          </CardContent>
        </Card>

        {/* Total */}
        {((type === 'facture_liee' && selectedItems.length > 0) || (type === 'economique' && parseFloat(amount) > 0)) && (
          <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-50 to-emerald-100">
            <CardContent className="p-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-emerald-700">Sous-total HT</span>
                  <span className="font-medium text-emerald-700">
                    {formatCurrency(calculateTotal().subtotalHT)}
                  </span>
                </div>
                {useVat && calculateTotal().totalVAT > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-emerald-700">TVA</span>
                    <span className="font-medium text-emerald-700">
                      {formatCurrency(calculateTotal().totalVAT)}
                    </span>
                  </div>
                )}
                {calculateTotal().totalCustomTaxes > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-emerald-700">Taxes</span>
                    <span className="font-medium text-emerald-700">
                      {formatCurrency(calculateTotal().totalCustomTaxes)}
                    </span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-emerald-800">Total TTC</span>
                  <span className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(calculateTotal().totalTTC)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} className="bg-green-600 hover:bg-green-700">
            <Receipt className="h-4 w-4 mr-2" />
            Créer l'avoir
          </Button>
        </div>
      </div>

        {/* Settings Modal */}
        <Dialog open={showSettingsModal} onOpenChange={setShowSettingsModal}>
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
                  checked={useVat}
                  onCheckedChange={setUseVat}
                />
              </div>

              {/* Devise */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Devise</Label>
                <Select value={selectedCurrency || 'default'} onValueChange={(value) => setSelectedCurrency(value === 'default' ? null : value)}>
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
                            checked={selectedCustomTaxes.includes(tax.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedCustomTaxes([...selectedCustomTaxes, tax.id]);
                              } else {
                                setSelectedCustomTaxes(selectedCustomTaxes.filter(id => id !== tax.id));
                              }
                            }}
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
              <Button variant="outline" onClick={() => setShowSettingsModal(false)}>
                Annuler
              </Button>
              <Button onClick={() => setShowSettingsModal(false)}>
                Appliquer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}