
import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Plus, Trash2, FileText, User, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClients } from '@/hooks/useClients';
import { useProducts } from '@/hooks/useProducts';
import { useCurrencies } from '@/hooks/useCurrencies';
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { UniversalPDFGenerator } from '@/components/pdf/UniversalPDFGenerator';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CreditNoteSettingsPopup } from './CreditNoteSettingsPopup';
import { useCreditNoteNumber } from '@/hooks/useCreditNoteNumber';
import { useInvoicesData } from '@/hooks/useInvoicesData';
import { calculateCustomTaxes, calculateCreditNoteTaxes, getTotalCustomTaxAmount } from '@/utils/customTaxCalculations';

interface CreditNoteItem {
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

interface CreditNoteModalProps {
  open: boolean;
  onClose: () => void;
  creditNote?: any;
  onSave: (data: any) => void;
}

export function CreditNoteModal({ open, onClose, creditNote, onSave }: CreditNoteModalProps) {
  const { organization, user } = useAuth();
  const { clients, loading: clientsLoading } = useClients();
  const { products, loading: productsLoading } = useProducts();
  const { currency } = useCurrency();
  const { currencies } = useCurrencies();
  const { customTaxes } = useCustomTaxes();
  const { generateCreditNoteNumber } = useCreditNoteNumber();
  const { invoices } = useInvoicesData();
  
  // Form state
  const [creditNoteNumber, setCreditNoteNumber] = useState(creditNote?.number || '');
  const [creditNoteDate, setCreditNoteDate] = useState(creditNote?.date || new Date().toISOString().split('T')[0]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState(creditNote?.client || null);
  const [creditNoteType, setCreditNoteType] = useState<'total' | 'partiel' | 'libre'>(creditNote?.type || 'libre');
  const [selectedInvoice, setSelectedInvoice] = useState<string>('');
  const [reason, setReason] = useState(creditNote?.reason || '');
  const [originalInvoiceNumber, setOriginalInvoiceNumber] = useState(creditNote?.originalInvoiceNumber || '');
  const [notes, setNotes] = useState(creditNote?.notes || '');
  
  // Settings popup
  const [settingsPopupOpen, setSettingsPopupOpen] = useState(false);
  const [settings, setSettings] = useState({
    useVat: true,
    customTaxesUsed: [] as string[],
    currencyId: null as string | null,
    useDiscount: true,
    salesChannel: 'local'
  });
  
  // Credit note items
  const [creditNoteItems, setCreditNoteItems] = useState<CreditNoteItem[]>(creditNote?.items || [
    { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: 20, discount: 0, total: 0 }
  ]);
  
  // Product search inline
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Invoice items for selected invoice
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [loadingInvoiceItems, setLoadingInvoiceItems] = useState(false);

  // Générer le numéro d'avoir automatiquement si c'est un nouveau
  useEffect(() => {
    if (open && !creditNote && !creditNoteNumber) {
      generateCreditNoteNumber().then(newNumber => {
        setCreditNoteNumber(newNumber);
      });
    }
  }, [open, creditNote, creditNoteNumber, generateCreditNoteNumber]);

  // Pré-remplir les champs lors de l'édition
  useEffect(() => {
    if (open && creditNote) {
      setCreditNoteNumber(creditNote.credit_note_number || '');
      setCreditNoteDate(creditNote.date || new Date().toISOString().split('T')[0]);
      setSelectedClient(creditNote.clients || null);
      setCreditNoteType(creditNote.type || 'libre');
      setReason(creditNote.reason || '');
      setNotes(creditNote.notes || '');
      
      // Load settings from existing credit note
      setSettings({
        useVat: true, // Default to true for existing credit notes
        customTaxesUsed: creditNote.custom_taxes_used || [],
        currencyId: creditNote.currency_id || null,
        useDiscount: true, // Default to true for existing credit notes
        salesChannel: creditNote.sales_channel || 'local'
      });
      
      // Pré-remplir les items s'ils existent
      if (creditNote.credit_note_items && creditNote.credit_note_items.length > 0) {
        const items = creditNote.credit_note_items.map((item: any) => ({
          id: item.id || Math.random().toString(),
          description: item.description || '',
          quantity: item.quantity || 1,
          unitPrice: item.unit_price || 0,
          vatRate: item.tax_rate || 20,
          discount: 0,
          total: item.total_price || 0,
          productId: item.product_id || undefined
        }));
        setCreditNoteItems(items);
      }
    } else if (open && !creditNote) {
      // Réinitialiser pour un nouveau avec devise par défaut
      setCreditNoteNumber('');
      setCreditNoteDate(new Date().toISOString().split('T')[0]);
      setSelectedClient(null);
      setCreditNoteType('libre');
      setReason('');
      setNotes('');
      setCreditNoteItems([
        { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: 20, discount: 0, total: 0 }
      ]);
      // Remettre les settings par défaut (devise de l'organisation)
      setSettings({
        useVat: true,
        customTaxesUsed: [],
        currencyId: null, // null = devise par défaut
        useDiscount: true,
        salesChannel: 'local'
      });
    }
  }, [open, creditNote]);

  // Fonction de nettoyage des timeouts
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Fetch invoice items when an invoice is selected
  useEffect(() => {
    const fetchInvoiceItems = async () => {
      if (!selectedInvoice) {
        setInvoiceItems([]);
        return;
      }

      setLoadingInvoiceItems(true);
      try {
        const { data, error } = await supabase
          .from('invoice_items')
          .select(`
            *,
            products (
              name,
              description,
              unit
            )
          `)
          .eq('invoice_id', selectedInvoice);

        if (error) {
          console.error('Error fetching invoice items:', error);
        } else {
          setInvoiceItems(data || []);
        }
      } catch (error) {
        console.error('Error fetching invoice items:', error);
      } finally {
        setLoadingInvoiceItems(false);
      }
    };

    fetchInvoiceItems();
  }, [selectedInvoice]);
  
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    (client.company && client.company.toLowerCase().includes(clientSearch.toLowerCase()))
  );

  // Fonction de recherche de produits avec debounce
  const handleProductSearch = (itemId: string, searchTerm: string) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    setActiveItemId(itemId);
    
    if (searchTerm.length >= 2) {
      searchTimeoutRef.current = setTimeout(() => {
        const filtered = products.filter(product =>
          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        setSearchSuggestions(filtered.slice(0, 5));
        setShowSuggestions(true);
      }, 300);
    } else {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Sélectionner un produit depuis les suggestions
  const selectProduct = (itemId: string, product: Product) => {
    const taxRate = product.tax_rate || 0;
    const unitPrice = product.price;
    
    setCreditNoteItems(creditNoteItems.map(item => {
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
    setShowSuggestions(false);
    setActiveItemId(null);
    setSearchSuggestions([]);
  };
  
  const addCreditNoteItem = () => {
    const newItem: CreditNoteItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      unitPrice: 0,
      vatRate: 20,
      discount: 0,
      total: 0
    };
    setCreditNoteItems([...creditNoteItems, newItem]);
  };
  
  const updateCreditNoteItem = (id: string, field: keyof CreditNoteItem, value: any) => {
    setCreditNoteItems(creditNoteItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unitPrice' || field === 'discount') {
          const subtotal = updated.quantity * updated.unitPrice;
          const discountAmount = subtotal * (updated.discount / 100);
          updated.total = -(subtotal - discountAmount); // Negative for credit notes
        }
        return updated;
      }
      return item;
    }));
  };

  // Format currency display
  const formatCurrency = (amount: number) => {
    // Utiliser la devise sélectionnée dans les settings ou la devise par défaut
    const selectedCurrency = settings.currencyId 
      ? currencies.find(c => c.id === settings.currencyId)
      : currencies.find(c => c.is_primary) || currency;
    
    const currencyCode = selectedCurrency?.code || currency.code;
    
    return amount.toLocaleString('fr-FR', { 
      style: 'currency', 
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Add invoice item to credit note items
  const addInvoiceItemToCreditNote = (invoiceItem: any) => {
    const newCreditNoteItem: CreditNoteItem = {
      id: Date.now().toString() + '_' + invoiceItem.id,
      description: invoiceItem.description || (invoiceItem.products?.name || ''),
      quantity: invoiceItem.quantity,
      unitPrice: invoiceItem.unit_price,
      vatRate: invoiceItem.tax_rate,
      discount: 0,
      total: -(invoiceItem.quantity * invoiceItem.unit_price), // Negative for credit notes
      productId: invoiceItem.product_id
    };
    setCreditNoteItems([...creditNoteItems, newCreditNoteItem]);
  };
  
  const removeCreditNoteItem = (id: string) => {
    setCreditNoteItems(creditNoteItems.filter(item => item.id !== id));
  };
  
  const calculateTotals = () => {
    const subtotalHT = creditNoteItems.reduce((sum, item) => sum + item.total, 0);
    const totalDiscount = creditNoteItems.reduce((sum, item) => {
      const subtotal = item.quantity * item.unitPrice;
      return sum + (subtotal * item.discount / 100);
    }, 0);
    
    // Calculate VAT only if enabled in settings
    const totalVAT = settings.useVat ? creditNoteItems.reduce((sum, item) => sum + (item.total * item.vatRate / 100), 0) : 0;
    
    // Calculate custom taxes for credit notes - same logic as quotes
    const selectedCustomTaxesList = customTaxes?.filter(tax => settings.customTaxesUsed.includes(tax.id)) || [];
    
    // Debug logging
    console.log('🔍 CreditNoteModal - Tax calculation debug:', {
      settings: {
        useVat: settings.useVat,
        customTaxesUsed: settings.customTaxesUsed,
        currencyId: settings.currencyId
      },
      availableCustomTaxes: customTaxes?.map(t => ({ id: t.id, name: t.name, active: t.active, is_fiscal_stamp: t.is_fiscal_stamp })),
      selectedCustomTaxesList: selectedCustomTaxesList.map(t => ({ id: t.id, name: t.name, is_fiscal_stamp: t.is_fiscal_stamp })),
      subtotalHT,
      totalVAT
    });
    
    const customTaxCalculations = calculateCreditNoteTaxes(subtotalHT, selectedCustomTaxesList, true);
    const totalCustomTaxes = getTotalCustomTaxAmount(customTaxCalculations);
    
    // For credit notes, all amounts should be negative
    // Ensure the total is correctly calculated with negative amounts
    const totalTTC = -(Math.abs(subtotalHT) + Math.abs(totalVAT) + Math.abs(totalCustomTaxes));
    
    console.log('🔍 CreditNoteModal - Final totals:', {
      subtotalHT,
      totalVAT,
      totalCustomTaxes,
      totalTTC,
      customTaxCalculations: customTaxCalculations.map(t => ({ name: t.name, amount: t.amount }))
    });
    
    return { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, totalTTC, customTaxCalculations };
  };
  
  const { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, totalTTC, customTaxCalculations } = calculateTotals();
  
  const handleSave = () => {
    const creditNoteData = {
      number: creditNoteNumber,
      date: creditNoteDate,
      client: selectedClient,
      type: creditNoteType,
      reason,
      originalInvoiceNumber,
      items: creditNoteItems,
      notes,
      settings,
      totals: { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, totalTTC }
    };
    onSave(creditNoteData);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold text-red-600">
              {creditNote ? 'Modifier l\'avoir' : 'Nouvel avoir'}
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSettingsPopupOpen(true)}
              className="text-gray-500 hover:text-gray-700"
              title="Paramètres"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header avec logo et infos organisation */}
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
                  <h2 className="text-2xl font-bold text-red-600">AVOIR</h2>
                  <div className="space-y-2 mt-2">
                    <div>
                      <Label htmlFor="creditNoteNumber">Numéro</Label>
                      <Input
                        id="creditNoteNumber"
                        value={creditNoteNumber}
                        readOnly
                        disabled
                        className="w-40 bg-muted text-muted-foreground cursor-not-allowed"
                        placeholder="Numéro généré automatiquement"
                      />
                    </div>
                    <div>
                      <Label htmlFor="creditNoteDate">Date</Label>
                      <Input
                        id="creditNoteDate"
                        type="date"
                        value={creditNoteDate}
                        onChange={(e) => setCreditNoteDate(e.target.value)}
                        className="w-40"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Section Client */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="mr-2 h-5 w-5" />
                Avoir pour
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Rechercher un client..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    className="pl-10"
                    disabled={clientsLoading}
                  />
                  {clientsLoading && <p className="text-sm text-gray-500 mt-2">Chargement des clients...</p>}
                </div>
                
                {clientSearch && !selectedClient && (
                  <div className="border rounded-lg max-h-48 overflow-y-auto">
                    {filteredClients.map((client) => (
                      <div
                        key={client.id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => {
                          setSelectedClient(client);
                          setClientSearch('');
                        }}
                      >
                        <div className="font-medium">{client.company || client.name}</div>
                        <div className="text-sm text-gray-600">{client.name}</div>
                        <div className="text-sm text-gray-500">{client.address}, {client.city}</div>
                      </div>
                    ))}
                  </div>
                )}
                
                {selectedClient && (
                  <div className="bg-red-50 p-4 rounded-lg">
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
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="originalInvoiceNumber">Facture d'origine</Label>
                    <Input
                      id="originalInvoiceNumber"
                      value={originalInvoiceNumber}
                      onChange={(e) => setOriginalInvoiceNumber(e.target.value)}
                      placeholder="Numéro de facture..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="reason">Motif de l'avoir</Label>
                    <Input
                      id="reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Motif de l'avoir..."
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section Type d'avoir */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Type d'avoir
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <div className="flex space-x-2">
                    <Button
                      variant={creditNoteType === 'total' ? 'default' : 'outline'}
                      onClick={() => setCreditNoteType('total')}
                      className={creditNoteType === 'total' ? 'bg-red-600 hover:bg-red-700' : ''}
                    >
                      Total
                    </Button>
                    <Button
                      variant={creditNoteType === 'partiel' ? 'default' : 'outline'}
                      onClick={() => setCreditNoteType('partiel')}
                      className={creditNoteType === 'partiel' ? 'bg-red-600 hover:bg-red-700' : ''}
                    >
                      Partiel
                    </Button>
                    <Button
                      variant={creditNoteType === 'libre' ? 'default' : 'outline'}
                      onClick={() => setCreditNoteType('libre')}
                      className={creditNoteType === 'libre' ? 'bg-red-600 hover:bg-red-700' : ''}
                    >
                      Libre (sans facture)
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    {creditNoteType === 'total' && 'Avoir pour le montant total de la facture liée'}
                    {creditNoteType === 'partiel' && 'Avoir pour une partie du montant de la facture liée'}
                    {creditNoteType === 'libre' && 'Avoir libre, non lié à une facture spécifique'}
                  </p>
                </div>
                
                {/* Sélection de facture pour Total et Partiel */}
                {(creditNoteType === 'total' || creditNoteType === 'partiel') && selectedClient && (
                  <div>
                    <Label htmlFor="invoice-select">Facture liée</Label>
                    <Select value={selectedInvoice} onValueChange={setSelectedInvoice}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Sélectionnez une facture" />
                      </SelectTrigger>
                      <SelectContent>
                        {invoices
                          ?.filter(invoice => invoice.client_id === selectedClient.id)
                          ?.map((invoice) => (
                            <SelectItem key={invoice.id} value={invoice.id}>
                              {invoice.invoice_number} - {formatCurrency(invoice.total_amount)} ({new Date(invoice.date).toLocaleDateString()})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Produits de la facture sélectionnée */}
          {selectedInvoice && invoiceItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Produits de la facture sélectionnée
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingInvoiceItems ? (
                  <p className="text-center text-gray-500">Chargement des produits...</p>
                ) : (
                  <div className="space-y-2">
                    {invoiceItems.map((invoiceItem) => (
                      <div key={invoiceItem.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex-1">
                          <div className="font-medium">
                            {invoiceItem.description || invoiceItem.products?.name || 'Produit sans nom'}
                          </div>
                          <div className="text-sm text-gray-500">
                            Quantité: {invoiceItem.quantity} • 
                            Prix unitaire: {formatCurrency(invoiceItem.unit_price)} • 
                            TVA: {invoiceItem.tax_rate}%
                          </div>
                          <div className="text-sm font-medium text-gray-700">
                            Total: {formatCurrency(invoiceItem.quantity * invoiceItem.unit_price)}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => addInvoiceItemToCreditNote(invoiceItem)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Ajouter
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Table des produits/services */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                 <CardTitle className="flex items-center">
                   <FileText className="mr-2 h-5 w-5" />
                   Éléments à créditer
                 </CardTitle>
                 <Button onClick={addCreditNoteItem} size="sm" className="bg-red-600 hover:bg-red-700">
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
                    <TableHead className="w-[10%] text-center">Remise %</TableHead>
                    <TableHead className="w-[10%] text-center">TVA</TableHead>
                    <TableHead className="w-[12%] text-right">Total HT</TableHead>
                    <TableHead className="w-[5%]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                   {creditNoteItems.map((item) => (
                     <TableRow key={item.id}>
                       <TableCell className="relative">
                         <Input
                           value={item.description}
                           onChange={(e) => {
                             updateCreditNoteItem(item.id, 'description', e.target.value);
                             handleProductSearch(item.id, e.target.value);
                           }}
                           placeholder="Tapez pour rechercher un produit..."
                           onFocus={() => {
                             setActiveItemId(item.id);
                             if (item.description.length >= 2) {
                               handleProductSearch(item.id, item.description);
                             }
                           }}
                           onBlur={(e) => {
                             // Délai pour permettre le clic sur une suggestion
                             setTimeout(() => {
                               const currentTarget = e.currentTarget;
                               const activeElement = document.activeElement;
                               if (!currentTarget || !activeElement || !currentTarget.contains(activeElement)) {
                                 setShowSuggestions(false);
                                 setActiveItemId(null);
                               }
                             }, 200);
                           }}
                           onKeyDown={(e) => {
                             if (e.key === 'Escape') {
                               setShowSuggestions(false);
                               setActiveItemId(null);
                             }
                           }}
                         />
                         
                         {/* Suggestions dropdown */}
                         {showSuggestions && activeItemId === item.id && searchSuggestions.length > 0 && (
                           <div 
                             className="absolute bg-white border border-gray-300 rounded-md shadow-xl z-[9999]"
                             style={{
                               top: '100%',
                               left: 0,
                               width: '100%',
                               marginTop: '4px'
                             }}
                           >
                             {searchSuggestions.map((product) => (
                               <div
                                 key={product.id}
                                 className="p-3 hover:bg-red-50 cursor-pointer border-b last:border-b-0 flex justify-between items-start transition-colors"
                                 onMouseDown={(e) => {
                                   e.preventDefault(); // Empêche le blur de l'input
                                   selectProduct(item.id, product);
                                 }}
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
                                 <div className="text-sm font-medium text-red-600 ml-3">
                                   {formatCurrency(product.price)}
                                 </div>
                               </div>
                             ))}
                           </div>
                         )}
                         
                         {/* Message si aucun résultat */}
                         {showSuggestions && activeItemId === item.id && searchSuggestions.length === 0 && item.description.length >= 2 && (
                           <div className="absolute top-full left-0 right-0 z-[100] bg-white border border-gray-200 rounded-md shadow-lg p-3 text-center text-gray-500 text-sm mt-1">
                             Aucun produit trouvé pour "{item.description}"
                           </div>
                         )}
                       </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateCreditNoteItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                          className="text-center"
                          min="0"
                          step="0.5"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateCreditNoteItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className="text-right"
                          min="0"
                          step="0.01"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.discount}
                          onChange={(e) => updateCreditNoteItem(item.id, 'discount', parseFloat(e.target.value) || 0)}
                          className="text-center"
                          min="0"
                          max="100"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.vatRate}
                          onChange={(e) => updateCreditNoteItem(item.id, 'vatRate', parseFloat(e.target.value) || 0)}
                          className="text-center"
                          min="0"
                          max="100"
                        />
                      </TableCell>
                       <TableCell className="text-right font-medium">
                         {formatCurrency(item.total)}
                       </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCreditNoteItem(item.id)}
                          disabled={creditNoteItems.length === 1}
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

          {/* Section Totaux */}
          <div className="flex justify-end">
            <Card className="w-80">
              <CardHeader>
                <CardTitle>Totaux à créditer</CardTitle>
              </CardHeader>
               <CardContent>
                 <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Sous-total HT:</span>
                      <span className="font-medium">{formatCurrency(Math.abs(subtotalHT + totalDiscount))}</span>
                    </div>
                    {totalDiscount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Remise totale:</span>
                        <span className="font-medium">-{formatCurrency(totalDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Net HT:</span>
                      <span className="font-medium">{formatCurrency(Math.abs(subtotalHT))}</span>
                    </div>
                    {settings.useVat && totalVAT > 0 && (
                      <div className="flex justify-between">
                        <span>TVA:</span>
                        <span className="font-medium">{formatCurrency(Math.abs(totalVAT))}</span>
                      </div>
                    )}
                     {customTaxCalculations && customTaxCalculations.length > 0 && customTaxCalculations.map(tax => (
                       <div key={tax.id} className="flex justify-between">
                         <span>{tax.name}:</span>
                         <span className="font-medium">{formatCurrency(Math.abs(tax.amount))}</span>
                       </div>
                     ))}
                    <div className="border-t pt-2">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total TTC:</span>
                        <span className="text-red-600">{formatCurrency(totalTTC)}</span>
                      </div>
                    </div>
                 </div>
               </CardContent>
            </Card>
          </div>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes additionnelles sur l'avoir..."
                className="w-full h-32 p-3 border rounded-md resize-none"
              />
            </CardContent>
          </Card>

           {/* Actions */}
           <div className="flex justify-end space-x-3">
             <Button variant="outline" onClick={onClose}>
               Annuler
             </Button>
             <Button variant="ghost" onClick={handleSave}>
               Enregistrer (comme brouillon)
             </Button>
             <Button onClick={handleSave} className="bg-red-600 hover:bg-red-700">
               Valider (générer l'avoir)
             </Button>
          </div>
        </div>
      </DialogContent>

      <CreditNoteSettingsPopup
        isOpen={settingsPopupOpen}
        onClose={() => setSettingsPopupOpen(false)}
        onApply={(newSettings) => setSettings(newSettings)}
        currentSettings={settings}
      />
    </Dialog>
  );
}
