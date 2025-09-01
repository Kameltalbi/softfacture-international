import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Plus, Trash2, FileText, User, Calendar, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClients } from '@/hooks/useClients';
import { useProducts } from '@/hooks/useProducts';
import { useInvoiceNumber } from '@/hooks/useInvoiceNumber';
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useCurrencies } from '@/hooks/useCurrencies';
import { calculateCustomTaxes, getTotalCustomTaxAmount } from '@/utils/customTaxCalculations';
import { InvoiceSettingsPopup } from '@/components/modals/InvoiceSettingsPopup';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  discount: number;
  total: number;
  productId?: string;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  unit: string | null;
  tax_rate?: number;
}

interface InvoiceModalProps {
  open: boolean;
  onClose: () => void;
  invoice?: any;
  onSave: (data: any) => void;
  selectedYear?: number;
  selectedMonth?: number;
}

export function InvoiceModal({ open, onClose, invoice, onSave, selectedYear, selectedMonth }: InvoiceModalProps) {
  const { organization, user } = useAuth();
  const { clients, loading: clientsLoading } = useClients();
  const { products, loading: productsLoading } = useProducts();
  const { nextInvoiceNumber, generateNextInvoiceNumber, isLoading: numberLoading } = useInvoiceNumber();
  const { customTaxes } = useCustomTaxes();
  const { currency } = useCurrency();
  const { currencies } = useCurrencies();
  const { toast } = useToast();
  
  // Form state variables
  const [invoiceNumber, setInvoiceNumber] = useState('');
  
  // Calculer la date par défaut - toujours date du jour
  const getDefaultDate = () => {
    // Toujours utiliser la date du jour
    return new Date().toISOString().split('T')[0];
  };
  
  const [invoiceDate, setInvoiceDate] = useState(getDefaultDate());
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  
  // Invoice settings popup
  const [showSettingsPopup, setShowSettingsPopup] = useState(false);
  const [invoiceSettings, setInvoiceSettings] = useState({
    useVat: true,
    customTaxesUsed: [],
    hasAdvance: false,
    advanceAmount: 0,
    currencyId: currencies.length > 0 ? currencies[0].id : '',
    useDiscount: true,
    salesChannel: 'local'
  });

  // Invoice items
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
    { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: 20, discount: 0, total: 0 }
  ]);

  // Mettre à jour les états quand l'invoice change
  useEffect(() => {
    if (invoice) {
      setInvoiceNumber(invoice.number || '');
      setInvoiceDate(invoice.date || getDefaultDate());
      setSelectedClient(invoice.client || null);
      setSubject(invoice.subject || '');
      setNotes(invoice.notes || '');
      
      setInvoiceSettings({
        useVat: invoice.invoiceSettings?.useVat ?? (invoice.use_vat ?? true),
        customTaxesUsed: invoice.invoiceSettings?.customTaxesUsed ?? (invoice.custom_taxes_used || []),
        hasAdvance: invoice.invoiceSettings?.hasAdvance ?? (invoice.has_advance ?? false),
        advanceAmount: invoice.invoiceSettings?.advanceAmount ?? (invoice.advance_amount || 0),
        currencyId: invoice.invoiceSettings?.currencyId ?? (invoice.currency_id ?? (currencies.length > 0 ? currencies[0].id : '')),
        useDiscount: invoice.invoiceSettings?.useDiscount ?? true,
        salesChannel: invoice.invoiceSettings?.salesChannel ?? (invoice.sales_channel ?? 'local')
      });
      
      if (invoice.items && invoice.items.length > 0) {
        setInvoiceItems(invoice.items);
      }
    } else {
      // Nouvelle facture - réinitialiser avec les valeurs par défaut
      setInvoiceDate(getDefaultDate());
      setSelectedClient(null);
      setSubject('');
      setNotes('');
      
      setInvoiceSettings({
        useVat: true,
        customTaxesUsed: [],
        hasAdvance: false,
        advanceAmount: 0,
        currencyId: currencies.length > 0 ? currencies[0].id : '',
        useDiscount: true,
        salesChannel: 'local'
      });
      
      setInvoiceItems([
        { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: 20, discount: 0, total: 0 }
      ]);
    }
  }, [invoice, currencies, selectedYear, selectedMonth]);

  // Auto-activate "timbre fiscal" for new invoices
  useEffect(() => {
    if (!invoice && customTaxes.length > 0) {
      const timbreFiscalTaxes = customTaxes
        .filter(tax => tax.name.toLowerCase().includes('timbre'))
        .map(tax => tax.id);
      
      if (timbreFiscalTaxes.length > 0) {
        setInvoiceSettings(prev => ({
          ...prev,
          customTaxesUsed: [...prev.customTaxesUsed, ...timbreFiscalTaxes]
        }));
      }
    }
  }, [customTaxes, invoice]);

  // Product search inline
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Client search modal
  const [showClientSearchModal, setShowClientSearchModal] = useState(false);
  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Fonction de nettoyage des timeouts
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Filter clients based on search
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    (client.company && client.company.toLowerCase().includes(clientSearch.toLowerCase()))
  );
  
  // Show preview of next invoice number but don't consume it until saving
  React.useEffect(() => {
    if (open && !invoice && !invoiceNumber) {
      // Show the next available number as preview, but don't consume it
      setInvoiceNumber(nextInvoiceNumber);
    }
  }, [open, invoice, nextInvoiceNumber]);

  // Open search modal for a specific item
  const openSearchModal = (itemId: string) => {
    setActiveItemId(itemId);
    setShowSearchModal(true);
    setSearchTerm('');
  };
  
  // Select client from search modal
  const selectClient = (client: any) => {
    setSelectedClient(client);
    setShowClientSearchModal(false);
    setClientSearch('');
  };

  // Filter products for search modal - real-time filtering
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  // Sélectionner un produit depuis les suggestions
  const selectProduct = (itemId: string, product: Product) => {
    const taxRate = product.tax_rate || 0;
    const unitPrice = product.price;
    
    setInvoiceItems(invoiceItems.map(item => {
      if (item.id === itemId) {
        return {
          ...item,
          description: product.name,
          unitPrice: unitPrice,
          vatRate: taxRate,
          total: unitPrice,
          productId: product.id
        };
      }
      return item;
    }));
    setShowSearchModal(false);
  };
  
  // Add a new empty invoice item
  const addInvoiceItem = () => {
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      unitPrice: 0,
      vatRate: 20,
      discount: 0,
      total: 0
    };
    setInvoiceItems([...invoiceItems, newItem]);
  };
  
  // Update an invoice item field and recalculate total
  const updateInvoiceItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setInvoiceItems(invoiceItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unitPrice' || field === 'discount') {
          const subtotal = updated.quantity * updated.unitPrice;
          const discountAmount = subtotal * (updated.discount / 100);
          updated.total = subtotal - discountAmount;
        }
        return updated;
      }
      return item;
    }));
  };
  
  // Remove an invoice item by id
  const removeInvoiceItem = (id: string) => {
    setInvoiceItems(invoiceItems.filter(item => item.id !== id));
  };
  
  // Calculate totals including custom taxes
  const calculateTotals = () => {
    // Calculate subtotal BEFORE discount (quantity * unitPrice)
    const subtotalHT = invoiceItems.reduce((sum, item) => {
      return sum + (item.quantity * item.unitPrice);
    }, 0);
    
    // Calculate total discount only if enabled
    const totalDiscount = invoiceSettings.useDiscount 
      ? invoiceItems.reduce((sum, item) => {
          const itemSubtotal = item.quantity * item.unitPrice;
          return sum + (itemSubtotal * item.discount / 100);
        }, 0)
      : 0;
    
    // Net HT = Subtotal - Discount
    const netHT = subtotalHT - totalDiscount;
    
    // Apply VAT only if enabled (based on net HT after discount)
    const totalVAT = invoiceSettings.useVat 
      ? invoiceItems.reduce((sum, item) => {
          const itemNetHT = item.quantity * item.unitPrice * (1 - item.discount / 100);
          return sum + (itemNetHT * item.vatRate / 100);
        }, 0)
      : 0;
    
    // Calculate custom taxes based on net HT (only active ones)
    const activeCustomTaxes = customTaxes.filter(tax => invoiceSettings.customTaxesUsed.includes(tax.id));
    const customTaxCalculations = calculateCustomTaxes(netHT, activeCustomTaxes, 'invoice');
    const totalCustomTaxes = getTotalCustomTaxAmount(customTaxCalculations);
    
    const totalTTC = netHT + totalVAT + totalCustomTaxes;
    
    // Calculate advance and balance due
    const advanceAmount = invoiceSettings.hasAdvance ? invoiceSettings.advanceAmount : 0;
    const balanceDue = totalTTC - advanceAmount;
    
    return { 
      subtotalHT, 
      totalDiscount, 
      netHT,
      totalVAT, 
      totalCustomTaxes, 
      totalTTC, 
      customTaxCalculations,
      advanceAmount,
      balanceDue
    };
  };
  
  const { subtotalHT, totalDiscount, netHT, totalVAT, totalCustomTaxes, totalTTC, customTaxCalculations, advanceAmount, balanceDue } = calculateTotals();
  
  // Handle create invoice action (validate and set as non paid)
  const handleCreateInvoice = async () => {
    // Vérifier qu'un client est sélectionné
    if (!selectedClient) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un client avant de créer la facture",
        variant: "destructive"
      });
      return;
    }

    // Vérifier qu'il y a au moins un article
    if (invoiceItems.length === 0 || invoiceItems.every(item => !item.description.trim())) {
      toast({
        title: "Erreur",
        description: "Veuillez ajouter au moins un article à la facture",
        variant: "destructive"
      });
      return;
    }

    // 🔧 VALIDATION DE DATE - DÉSACTIVÉE TEMPORAIREMENT
    // La validation de date a été supprimée pour permettre la modification des dates
    // des factures existantes

    const invoiceData = {
      number: '', // Le trigger générera automatiquement le numéro
      date: invoiceDate, // Préserver la date sélectionnée par l'utilisateur
      client: selectedClient,
      subject,
      items: invoiceItems,
      notes,
      totals: { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, totalTTC },
      customTaxes: customTaxCalculations,
      invoiceSettings,
      currencyId: invoiceSettings.currencyId
      // ✅ Ne pas spécifier de statut, il sera automatiquement 'unpaid'
    };
    onSave(invoiceData);
    onClose();
  };

  // Format currency display
  const formatCurrency = (amount: number) => {
    // Utiliser la devise sélectionnée pour cette facture, ou la devise par défaut
    const selectedCurrency = currencies.find(c => c.id === invoiceSettings.currencyId) || currency;
    return amount.toLocaleString('fr-FR', { 
      style: 'currency', 
      currency: selectedCurrency.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-blue-600">
            {invoice ? 'Modifier la facture' : 'Nouvelle facture'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header with logo and organization info */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-4">
                  {organization?.logo_url && (
                    <img src={organization.logo_url} alt="Logo" className="h-16 w-16 object-contain" />
                  )}
                  <div>
                    <h3 className="text-lg font-semibold">{organization?.name || user?.user_metadata?.company_name || 'Mon Entreprise'}</h3>
                    <p className="text-sm text-gray-600">{organization?.address || user?.user_metadata?.company_address}</p>
                    <p className="text-sm text-gray-600">{organization?.email || user?.email}</p>
                    <p className="text-sm text-gray-600">{organization?.phone || user?.user_metadata?.company_phone}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-2xl font-bold text-blue-600">FACTURE</h2>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSettingsPopup(true)}
                      className="ml-4 bg-red-600 text-white border-red-600 hover:bg-red-700 hover:border-red-700"
                    >
                      <Settings className="h-4 w-4 mr-1" />
                      Paramètres
                    </Button>
                  </div>
                  <div className="space-y-2 mt-2">
                    <div>
                       <Label htmlFor="invoiceNumber">Numéro</Label>
                       <Input
                         id="invoiceNumber"
                         value={invoiceNumber}
                         readOnly
                         disabled
                         className="w-40 bg-muted text-muted-foreground cursor-not-allowed"
                         placeholder="Numéro généré automatiquement"
                       />
                    </div>
                    <div>
                      <Label htmlFor="invoiceDate">Date</Label>
                      <Input
                        id="invoiceDate"
                        type="date"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                        className="w-40"
                        disabled={invoice && (invoice.status === 'sent' || invoice.status === 'paid' || invoice.status === 'envoyee' || invoice.status === 'payee')}
                        title={invoice && (invoice.status === 'sent' || invoice.status === 'paid' || invoice.status === 'envoyee' || invoice.status === 'payee') ? 'La date ne peut pas être modifiée pour une facture envoyée ou payée' : ''}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Client Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="mr-2 h-5 w-5" />
                Facturer à
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Rechercher un client..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      className="pl-10"
                      disabled={clientsLoading}
                    />
                  </div>
                  <Button 
                    onClick={() => setShowClientSearchModal(true)}
                    variant="outline"
                    size="sm"
                    disabled={clientsLoading}
                  >
                    Rechercher
                  </Button>
                </div>
                {clientsLoading && <p className="text-sm text-gray-500 mt-2">Chargement des clients...</p>}
                
                {selectedClient && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold">{selectedClient.company || selectedClient.name}</h4>
                        <p className="text-sm text-gray-600">{selectedClient.name}</p>
                        <p className="text-sm text-gray-600">{selectedClient.address}</p>
                        <p className="text-sm text-gray-600">{selectedClient.city} {selectedClient.postal_code}</p>
                        <p className="text-sm text-gray-600">{selectedClient.email}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedClient(null)}
                      >
                        Changer
                      </Button>
                    </div>
                  </div>
                )}
                
                <div>
                  <Label htmlFor="subject">Référence de la facture</Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Référence de la facture..."
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Products/Services Table */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Produits / Services
                </CardTitle>
                <Button onClick={addInvoiceItem} size="sm" className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-1" />
                  Ajouter une ligne
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[35%]">Description</TableHead>
                    <TableHead className="w-[12%] text-center">Quantité</TableHead>
                    <TableHead className="w-[12%] text-right">Prix unitaire HT</TableHead>
                    {invoiceSettings.useDiscount && <TableHead className="w-[10%] text-center">Remise %</TableHead>}
                    {invoiceSettings.useVat && <TableHead className="w-[10%] text-center">TVA</TableHead>}
                    <TableHead className="w-[12%] text-right">Total HT</TableHead>
                    <TableHead className="w-[5%]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoiceItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="relative">
                        <div className="flex gap-2">
                          <Input
                            value={item.description}
                            onChange={(e) => {
                              updateInvoiceItem(item.id, 'description', e.target.value);
                            }}
                            placeholder="Tapez pour rechercher un produit..."
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openSearchModal(item.id)}
                            className="whitespace-nowrap"
                          >
                            <Search className="h-4 w-4 mr-1" />
                            Rechercher
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateInvoiceItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                          className="text-center"
                          min="0"
                          step="0.5"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateInvoiceItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className="text-right"
                          min="0"
                          step="0.01"
                        />
                      </TableCell>
                      {invoiceSettings.useDiscount && (
                        <TableCell>
                          <Input
                            type="number"
                            value={item.discount}
                            onChange={(e) => updateInvoiceItem(item.id, 'discount', parseFloat(e.target.value) || 0)}
                            className="text-center"
                            min="0"
                            max="100"
                          />
                        </TableCell>
                      )}
                      {invoiceSettings.useVat && (
                        <TableCell>
                          <Input
                            type="number"
                            value={item.vatRate}
                            onChange={(e) => updateInvoiceItem(item.id, 'vatRate', parseFloat(e.target.value) || 0)}
                            className="text-center"
                            min="0"
                            max="100"
                          />
                        </TableCell>
                      )}
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.total)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeInvoiceItem(item.id)}
                          disabled={invoiceItems.length === 1}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Totals Section */}
          <div className="flex justify-end">
            <Card className="w-80">
              <CardHeader>
                <CardTitle>Totaux</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Sous-total HT:</span>
                    <span className="font-medium">{formatCurrency(subtotalHT)}</span>
                  </div>
                   {invoiceSettings.useDiscount && totalDiscount > 0 && (
                     <div className="flex justify-between text-green-600">
                       <span>Remise totale:</span>
                       <span className="font-medium">-{formatCurrency(totalDiscount)}</span>
                     </div>
                   )}
                   <div className="flex justify-between">
                     <span>Net HT:</span>
                     <span className="font-medium">{formatCurrency(netHT)}</span>
                   </div>
                   
                   {/* Afficher la TVA seulement si elle est activée */}
                   {invoiceSettings.useVat && (
                     <div className="flex justify-between">
                       <span>TVA:</span>
                       <span className="font-medium">{formatCurrency(totalVAT)}</span>
                     </div>
                   )}
                  
                   {/* Display custom taxes */}
                   {customTaxCalculations.map((tax) => (
                     <div key={tax.id} className="flex justify-between text-orange-600">
                       <span>{tax.name}:</span>
                       <span className="font-medium">{formatCurrency(tax.amount)}</span>
                     </div>
                   ))}
                  
                   <div className="border-t pt-2">
                     <div className="flex justify-between text-lg font-bold">
                       <span>Total TTC:</span>
                       <span className="text-blue-600">{formatCurrency(totalTTC)}</span>
                     </div>
                     
                     {/* Avance perçue et solde à payer */}
                     {invoiceSettings.hasAdvance && (
                       <>
                         <div className="flex justify-between items-center text-purple-600 mt-2">
                           <span>Avance perçue:</span>
                           <div className="flex items-center gap-2">
                             <Input
                               type="number"
                               min="0"
                               step="0.01"
                               value={invoiceSettings.advanceAmount}
                               onChange={(e) => setInvoiceSettings(prev => ({
                                 ...prev,
                                 advanceAmount: parseFloat(e.target.value) || 0
                               }))}
                               className="w-24 h-8 text-right text-sm"
                               placeholder="0.00"
                             />
                             <span className="font-medium">TND</span>
                           </div>
                         </div>
                         <div className="flex justify-between text-xl font-bold text-red-600 border-t mt-2 pt-2">
                           <span>Solde à payer:</span>
                           <span>{formatCurrency(balanceDue)}</span>
                         </div>
                       </>
                     )}
                   </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Notes Section */}
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes additionnelles..."
                className="w-full h-32 p-3 border rounded-md resize-none"
              />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button onClick={handleCreateInvoice} className="bg-blue-600 hover:bg-blue-700">
              Créer facture
            </Button>
          </div>
        </div>

        {/* Settings Popup */}
        <InvoiceSettingsPopup
          isOpen={showSettingsPopup}
          onClose={() => setShowSettingsPopup(false)}
          onApply={(settings) => setInvoiceSettings(settings)}
          currentSettings={invoiceSettings}
          totalAmount={totalTTC}
        />

        {/* Product Search Modal */}
        <Dialog open={showSearchModal} onOpenChange={setShowSearchModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Rechercher un produit</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Tapez pour rechercher un produit..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  autoFocus
                />
              </div>
              
              <div className="max-h-96 overflow-y-auto border rounded-lg">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 flex justify-between items-start transition-colors"
                      onClick={() => selectProduct(activeItemId!, product)}
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm text-gray-900">{product.name}</div>
                        {product.description && (
                          <div className="text-xs text-gray-500 mt-1">{product.description}</div>
                        )}
                        <div className="text-xs text-gray-400 mt-1">
                          {product.unit && `Unité: ${product.unit}`}
                        </div>
                      </div>
                      <div className="text-sm font-medium text-blue-600 ml-3">
                        {formatCurrency(product.price)}
                      </div>
                    </div>
                  ))
                ) : searchTerm.length > 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    Aucun produit trouvé pour "{searchTerm}"
                  </div>
                ) : (
                  <div className="p-4 text-center text-gray-500">
                    🔍 Tapez pour rechercher des produits
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Client Search Modal */}
        <Dialog open={showClientSearchModal} onOpenChange={setShowClientSearchModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Rechercher un client</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Tapez pour rechercher un client..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className="pl-10"
                  autoFocus
                />
              </div>
              
              <div className="max-h-96 overflow-y-auto border rounded-lg">
                {filteredClients.length > 0 ? (
                  filteredClients.map((client) => (
                    <div
                      key={client.id}
                      className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 flex justify-between items-start transition-colors"
                      onClick={() => selectClient(client)}
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm text-gray-900">{client.company || client.name}</div>
                        <div className="text-xs text-gray-600 mt-1">{client.name}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {client.address}, {client.city}
                        </div>
                        {client.email && (
                          <div className="text-xs text-gray-400 mt-1">{client.email}</div>
                        )}
                      </div>
                    </div>
                  ))
                ) : clientSearch.length > 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    Aucun client trouvé pour "{clientSearch}"
                  </div>
                ) : (
                  <div className="p-4 text-center text-gray-500">
                    🔍 Tapez pour rechercher des clients
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}
