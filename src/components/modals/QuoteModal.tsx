import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Plus, Trash2, FileText, User, Calendar, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { UniversalPDFGenerator } from '@/components/pdf/UniversalPDFGenerator';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { useQuoteNumber } from '@/hooks/useQuoteNumber';
import { useCurrencies } from '@/hooks/useCurrencies';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { calculateCustomTaxes, getTotalCustomTaxAmount, TaxCalculation } from '@/utils/customTaxCalculations';

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  discount: number;
  total: number;
  productId?: string;
}

interface Client {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  unit: string | null;
  tax_rate?: number;
}

interface QuoteModalProps {
  open: boolean;
  onClose: () => void;
  quote?: any;
  onSave: (data: any) => void;
  customTaxes?: any[]; // Ajout des taxes personnalisées passées depuis le parent
}

export function QuoteModal({ open, onClose, quote, onSave, customTaxes: parentCustomTaxes }: QuoteModalProps) {
  const { organization, user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { currency } = useCurrency();
  const { customTaxes: hookCustomTaxes } = useCustomTaxes();
  const { currencies } = useCurrencies();
  const { generateQuoteNumber } = useQuoteNumber();
  
  // Utiliser les taxes personnalisées du parent si disponibles, sinon celles du hook
  const customTaxes = parentCustomTaxes || hookCustomTaxes;
  
  // State for clients and products
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Paramètres du devis
  const [useVat, setUseVat] = useState(quote?.use_vat ?? true);
  const [selectedCurrency, setSelectedCurrency] = useState(quote?.currency_id || null);
  const [selectedCustomTaxes, setSelectedCustomTaxes] = useState<string[]>(quote?.custom_taxes_used || []);
  const [showDiscount, setShowDiscount] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // Form state - Utilise maintenant le hook useDocumentNumber
  const [quoteNumber, setQuoteNumber] = useState(quote?.quote_number || '');
  const [quoteDate, setQuoteDate] = useState(quote?.date || new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState(quote?.validUntil || '');
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(quote?.client || null);
  const [subject, setSubject] = useState(quote?.subject || '');
  const [notes, setNotes] = useState(quote?.notes || '');
  const [conditions, setConditions] = useState(quote?.conditions || '');
  
  // Quote items
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>(quote?.items || [
    { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: useVat ? 20 : 0, discount: 0, total: 0 }
  ]);
  
  // Product search inline
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Fonction de nettoyage des timeouts
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Filter products for search modal
  // Filter products for search modal - real-time filtering
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Fetch clients from Supabase
  const fetchClients = async () => {
    if (!organization?.id) return;

    try {
      setClientsLoading(true);
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('organization_id', organization.id)
        .order('name');

      if (error) throw error;
      setClients(data || []);
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching clients:', err);
    } finally {
      setClientsLoading(false);
    }
  };

  // Fetch products from Supabase
  const fetchProducts = async () => {
    if (!organization?.id) return;

    try {
      setProductsLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('id, name, description, price, unit, tax_rate')
        .eq('organization_id', organization.id)
        .eq('active', true)
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching products:', err);
    } finally {
      setProductsLoading(false);
    }
  };

  // Load data when modal opens
  useEffect(() => {
    if (open && organization?.id) {
      fetchClients();
      fetchProducts();
      
      // Si c'est un nouveau devis sans numéro, générer un numéro via les paramètres
      if (!quote && !quoteNumber) {
        generateQuoteNumber().then(newNumber => {
          setQuoteNumber(newNumber);
        });
      }
    }
  }, [open, organization?.id, quote, quoteNumber]);

  // Load quote data when editing
  useEffect(() => {
    if (quote && open) {
      // Debug: Log what quote data we're receiving
      process.env.NODE_ENV !== "production" && console.log('🔍 Loading quote for editing:', {
        quote_number: quote.quote_number,
        quote_items_count: quote.quote_items?.length || 0,
        quote_items: quote.quote_items?.map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price
        }))
      });
      
      // Reset form with quote data
      setQuoteNumber(quote.quote_number || '');
      setQuoteDate(quote.date || new Date().toISOString().split('T')[0]);
      setValidUntil(quote.valid_until || '');
      setNotes(quote.notes || '');
      setSelectedClient(quote.clients || null);
      
      // Charger les paramètres du devis existant
      setUseVat(quote.use_vat ?? true);
      setSelectedCurrency(quote.currency_id || null);
      setSelectedCustomTaxes(quote.custom_taxes_used || []);
      
      // Load quote items if they exist
      if (quote.quote_items && quote.quote_items.length > 0) {
        const formattedItems = quote.quote_items.map((item: any) => ({
          id: item.id?.toString() || Date.now().toString(),
          description: item.description || '',
          quantity: item.quantity || 1,
          unitPrice: item.unit_price || 0,
          vatRate: item.tax_rate || 20,
          discount: item.discount || 0,
          total: item.total_price || 0,
          productId: item.product_id
        }));
        
        process.env.NODE_ENV !== "production" && console.log('✅ Formatted quote items:', formattedItems);
        setQuoteItems(formattedItems);
      } else {
        process.env.NODE_ENV !== "production" && console.log('⚠️ No quote items found, creating empty item');
        // Si pas d'éléments, créer un élément vide par défaut
        setQuoteItems([
          { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: useVat ? 20 : 0, discount: 0, total: 0 }
        ]);
      }
    } else if (!quote && open) {
      // Reset form for new quote
      setQuoteNumber('');
      setQuoteDate(new Date().toISOString().split('T')[0]);
      setValidUntil('');
      setNotes('');
      setSelectedClient(null);
      setQuoteItems([
        { id: '1', description: '', quantity: 1, unitPrice: 0, vatRate: useVat ? 20 : 0, discount: 0, total: 0 }
      ]);
      
      // Reset parameters for new quote
      setUseVat(true);
      setSelectedCurrency(null);
      
      // Auto-activate "timbre fiscal" for new quotes
      const timbreFiscalTaxes = customTaxes
        .filter(tax => tax.active && tax.is_fiscal_stamp)
        .map(tax => tax.id);
      
      setSelectedCustomTaxes(timbreFiscalTaxes);
    }
  }, [quote, open]);
  
  
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    (client.company && client.company.toLowerCase().includes(clientSearch.toLowerCase()))
  );

  // Debug: afficher les produits chargés
  useEffect(() => {
    if (products.length > 0) {
      process.env.NODE_ENV !== "production" && console.log('Produits chargés:', products.length, products);
    }
  }, [products]);

  // Update VAT rates when useVat setting changes
  useEffect(() => {
    setQuoteItems(prevItems => 
      prevItems.map(item => ({
        ...item,
        vatRate: useVat ? (item.vatRate || 20) : 0
      }))
    );
  }, [useVat]);
  
  const addQuoteItem = () => {
    const newItem: QuoteItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      unitPrice: 0,
      vatRate: useVat ? 20 : 0,
      discount: 0,
      total: 0
    };
    setQuoteItems([...quoteItems, newItem]);
  };
  
  const updateQuoteItem = (id: string, field: keyof QuoteItem, value: any) => {
    setQuoteItems(quoteItems.map(item => {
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

  // Fonction de recherche de produits avec debounce améliorée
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
        process.env.NODE_ENV !== "production" && console.log('Recherche produits:', searchTerm, 'Résultats:', filtered);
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
    // Utiliser la TVA exacte du produit (même si c'est 0)
    const taxRate = product.tax_rate || 0;
    // Utiliser le prix du produit directement
    const unitPrice = product.price;
    
    setQuoteItems(quoteItems.map(item => {
      if (item.id === itemId) {
        // Combiner le nom et la description du produit
        const description = product.description && product.description.trim() 
          ? `${product.name} - ${product.description}`
          : product.name;
        
        return {
          ...item,
          description: description,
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
  
  const removeQuoteItem = (id: string) => {
    setQuoteItems(quoteItems.filter(item => item.id !== id));
  };
  
  const calculateTotals = () => {
    const subtotalHT = quoteItems.reduce((sum, item) => sum + item.total, 0);
    const totalDiscount = quoteItems.reduce((sum, item) => {
      const subtotal = item.quantity * item.unitPrice;
      return sum + (subtotal * item.discount / 100);
    }, 0);
    const totalVAT = quoteItems.reduce((sum, item) => sum + (item.total * item.vatRate / 100), 0);
    
    // Calculate custom taxes
    const selectedCustomTaxesList = customTaxes?.filter(tax => selectedCustomTaxes.includes(tax.id)) || [];
    const customTaxCalculations = calculateCustomTaxes(subtotalHT, selectedCustomTaxesList, 'quotes', true);
    const totalCustomTaxes = getTotalCustomTaxAmount(customTaxCalculations);
    
    const totalTTC = subtotalHT + totalVAT + totalCustomTaxes;
    
    return { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, customTaxCalculations, totalTTC };
  };
  
  const { subtotalHT, totalDiscount, totalVAT, totalCustomTaxes, customTaxCalculations, totalTTC } = calculateTotals();
  

  
  // Set default validity (30 days from now)
  React.useEffect(() => {
    if (!validUntil) {
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 30);
      setValidUntil(defaultDate.toISOString().split('T')[0]);
    }
  }, [validUntil]);
  
  const handleSave = async (status: 'draft' | 'pending' | 'accepted' = 'draft') => {
    if (!organization?.id || !selectedClient) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un client",
        variant: "destructive"
      });
      return;
    }

    if (quoteItems.length === 0 || quoteItems.every(item => !item.description.trim())) {
      toast({
        title: "Erreur",
        description: "Veuillez ajouter au moins un service",
        variant: "destructive"
      });
      return;
    }

    try {
      setSaving(true);

      // Si c'est un nouveau devis, s'assurer d'avoir un numéro via les paramètres
      let finalQuoteNumber = quoteNumber;
      if (!quote && !finalQuoteNumber) {
        finalQuoteNumber = await generateQuoteNumber();
        setQuoteNumber(finalQuoteNumber);
      }

      process.env.NODE_ENV !== "production" && console.log('Saving quote with number:', finalQuoteNumber);

      process.env.NODE_ENV !== "production" && console.log('💾 Saving quote with custom taxes:', {
        quoteNumber: finalQuoteNumber,
        selectedCustomTaxes,
        customTaxesLength: selectedCustomTaxes.length,
        customTaxesDetails: selectedCustomTaxes.map(id => 
          customTaxes.find(tax => tax.id === id)?.name
        )
      });

      let savedQuote;
      let quoteError;

      if (quote?.id) {
        // Update existing quote
        const { data, error } = await supabase
          .from('quotes')
          .update({
            quote_number: finalQuoteNumber,
            date: quoteDate,
            valid_until: validUntil,
            client_id: selectedClient.id,
            status: status,
            notes,
            subtotal: subtotalHT,
            tax_amount: totalVAT,
            total_amount: totalTTC,
            currency_id: selectedCurrency,
            custom_taxes_used: selectedCustomTaxes,
            use_vat: useVat,
            updated_at: new Date().toISOString()
          })
          .eq('id', quote.id)
          .select()
          .single();
        
        savedQuote = data;
        quoteError = error;
      } else {
        // Create new quote
        const { data, error } = await supabase
          .from('quotes')
          .insert({
            quote_number: finalQuoteNumber,
            date: quoteDate,
            valid_until: validUntil,
            client_id: selectedClient.id,
            organization_id: organization.id,
            status: status,
            notes,
            subtotal: subtotalHT,
            tax_amount: totalVAT,
            total_amount: totalTTC,
            currency_id: selectedCurrency,
            custom_taxes_used: selectedCustomTaxes,
            use_vat: useVat
          })
          .select()
          .single();
        
        savedQuote = data;
        quoteError = error;
      }

      if (quoteError) {
        process.env.NODE_ENV !== "production" && console.error('Quote save error:', quoteError);
        
        // Si c'est une erreur de duplication de numéro, générer un nouveau numéro et réessayer
        if (quoteError.code === '23505' && quoteError.message?.includes('quotes_organization_id_quote_number_key')) {
          // process.env.NODE_ENV !== "production" && console.log('Duplicate quote number detected, generating new number...'); // 🧹 Removed in production
          const newQuoteNumber = await generateQuoteNumber();
          setQuoteNumber(newQuoteNumber);
          
          // Réessayer avec le nouveau numéro
          if (quote?.id) {
            const { data, error } = await supabase
              .from('quotes')
              .update({
                quote_number: newQuoteNumber,
                date: quoteDate,
                valid_until: validUntil,
                client_id: selectedClient.id,
                organization_id: organization.id,
                status,
                notes,
                subtotal: subtotalHT,
                tax_amount: totalVAT,
                total_amount: totalTTC,
                currency_id: selectedCurrency || null,
                custom_taxes_used: selectedCustomTaxes,
                use_vat: useVat
              })
              .eq('id', quote.id)
              .select()
              .single();
            
            if (error) throw error;
            savedQuote = data;
          } else {
            const { data, error } = await supabase
              .from('quotes')
              .insert({
                quote_number: newQuoteNumber,
                date: quoteDate,
                valid_until: validUntil,
                client_id: selectedClient.id,
                organization_id: organization.id,
                status,
                notes,
                subtotal: subtotalHT,
                tax_amount: totalVAT,
                total_amount: totalTTC,
                currency_id: selectedCurrency || null,
                custom_taxes_used: selectedCustomTaxes,
                use_vat: useVat
              })
              .select()
              .single();
            
            if (error) throw error;
            savedQuote = data;
          }
        } else {
          throw quoteError;
        }
      }

      // Handle quote items
      if (quote?.id) {
        // Delete existing items first for update
        await supabase
          .from('quote_items')
          .delete()
          .eq('quote_id', quote.id);
      }

      // Save quote items
      const quoteItemsToSave = quoteItems
        .filter(item => item.description.trim())
        .map(item => ({
          quote_id: savedQuote.id,
          organization_id: organization.id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          tax_rate: item.vatRate,
          total_price: item.total,
          discount: item.discount || 0,
          discount_type: 'percentage'
        }));

      if (quoteItemsToSave.length > 0) {
        const { error: itemsError } = await supabase
          .from('quote_items')
          .insert(quoteItemsToSave);

        if (itemsError) {
          process.env.NODE_ENV !== "production" && console.error('Quote items save error:', itemsError);
          throw itemsError;
        }
      }

      // Refresh quotes list
      queryClient.invalidateQueries({ queryKey: ['quotes'] });

      toast({
        title: "Succès",
        description: quote?.id 
          ? "Le devis a été modifié avec succès" 
          : (status === 'draft' ? "Le devis a été enregistré comme brouillon" : "Le devis a été créé avec succès")
      });

      const quoteData = {
        number: finalQuoteNumber,
        date: quoteDate,
        validUntil,
        client: selectedClient,
        subject,
        items: quoteItems,
        notes,
        conditions,
        totals: { subtotalHT, totalDiscount, totalVAT, totalTTC }
      };
      
      onSave(quoteData);
      onClose();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error saving quote:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la création du devis",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  

  // Prepare PDF data
  const pdfData = {
    number: quoteNumber,
    date: quoteDate,
    validUntil,
    notes,
    conditions
  };

  const companyData = {
    name: organization?.name || user?.user_metadata?.company_name || 'Mon Entreprise',
    address: organization?.address || user?.user_metadata?.company_address,
    email: organization?.email || user?.email,
    phone: organization?.phone || user?.user_metadata?.company_phone,
    logo_url: organization?.logo_url
  };

  const filteredItems = quoteItems.filter(item => item.description.trim());

  const formatCurrency = (amount: number) => {
    // Utiliser la devise sélectionnée dans les settings ou la devise par défaut
    const currentCurrency = selectedCurrency 
      ? currencies.find(c => c.id === selectedCurrency)
      : currencies.find(c => c.is_primary) || currency;
    
    const currencyCode = currentCurrency?.code || currency.code;
    
    // Afficher toujours avec 2 décimales pour la cohérence
    return amount.toLocaleString('fr-FR', { 
      style: 'currency', 
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const openSearchModal = (itemId: string) => {
    setActiveItemId(itemId);
    setSearchTerm(''); // Clear previous search term
    setShowSuggestions(false); // Hide suggestions
    setShowSearchModal(true);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex justify-between items-center">
            <DialogTitle className="text-2xl font-bold text-purple-600">
              {quote ? 'Modifier le devis' : 'Nouveau devis'}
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
                  <h2 className="text-2xl font-bold text-purple-600">DEVIS</h2>
                  <div className="space-y-2 mt-2">
                    <div>
                      <Label htmlFor="quoteNumber">Numéro</Label>
                      <Input
                        id="quoteNumber"
                        value={quoteNumber}
                        readOnly
                        disabled
                        className="w-40 bg-muted text-muted-foreground cursor-not-allowed"
                        placeholder="Numéro généré automatiquement"
                      />
                    </div>
                    <div>
                      <Label htmlFor="quoteDate">Date</Label>
                      <Input
                        id="quoteDate"
                        type="date"
                        value={quoteDate}
                        onChange={(e) => setQuoteDate(e.target.value)}
                        className="w-40"
                      />
                    </div>
                    <div>
                      <Label htmlFor="validUntil">Valide jusqu'au</Label>
                      <Input
                        id="validUntil"
                        type="date"
                        value={validUntil}
                        onChange={(e) => setValidUntil(e.target.value)}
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
                Devis pour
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
                  <div className="bg-purple-50 p-4 rounded-lg">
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
                  <Label htmlFor="subject">Référence du devis</Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Référence du devis..."
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table des services */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Services / Prestations
                </CardTitle>
                <Button onClick={addQuoteItem} size="sm" className="bg-purple-600 hover:bg-purple-700">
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
                     {showDiscount && <TableHead className="w-[10%] text-center">Remise %</TableHead>}
                     {useVat && <TableHead className="w-[10%] text-center">TVA</TableHead>}
                     <TableHead className="w-[12%] text-right">Total HT</TableHead>
                     <TableHead className="w-[5%]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quoteItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="relative">
                        <div className="flex gap-2">
                          <Input
                            value={item.description}
                            onChange={(e) => {
                              updateQuoteItem(item.id, 'description', e.target.value);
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
                          onChange={(e) => updateQuoteItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                          className="text-center"
                          min="0"
                          step="0.5"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateQuoteItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className="text-right"
                          min="0"
                          step="0.01"
                        />
                      </TableCell>
                       {showDiscount && (
                         <TableCell>
                           <Input
                             type="number"
                             value={item.discount}
                             onChange={(e) => updateQuoteItem(item.id, 'discount', parseFloat(e.target.value) || 0)}
                             className="text-center"
                             min="0"
                             max="100"
                           />
                         </TableCell>
                       )}
                      {useVat && (
                        <TableCell>
                          <Input
                            type="number"
                            value={item.vatRate}
                            onChange={(e) => updateQuoteItem(item.id, 'vatRate', parseFloat(e.target.value) || 0)}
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
                          onClick={() => removeQuoteItem(item.id)}
                          disabled={quoteItems.length === 1}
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
                <CardTitle>Totaux</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Sous-total HT:</span>
                    <span className="font-medium">{formatCurrency(subtotalHT + totalDiscount)}</span>
                  </div>
                  {totalDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Remise totale:</span>
                      <span className="font-medium">-{formatCurrency(totalDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Net HT:</span>
                    <span className="font-medium">{formatCurrency(subtotalHT)}</span>
                  </div>
                  {useVat && (
                    <div className="flex justify-between">
                      <span>TVA:</span>
                      <span className="font-medium">{formatCurrency(totalVAT)}</span>
                    </div>
                  )}
                  {/* Custom Taxes */}
                  {customTaxCalculations.length > 0 && customTaxCalculations.map((tax) => (
                    <div key={tax.id} className="flex justify-between text-sm">
                      <span>{tax.name}:</span>
                      <span className="font-medium">{formatCurrency(tax.amount)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-2">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total {useVat ? 'TTC' : 'HT'}:</span>
                      <span className="text-purple-600">{formatCurrency(useVat ? totalTTC : (subtotalHT + totalCustomTaxes))}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Validité */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="mr-2 h-5 w-5" />
                Validité du devis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm">
                  <strong>Ce devis est valable jusqu'au {validUntil ? new Date(validUntil).toLocaleDateString('fr-FR') : 'Non spécifiée'}</strong>
                </p>
                <p className="text-xs text-gray-600 mt-2">
                  Passé cette date, les prix et conditions pourront être révisés.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Conditions et Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Conditions particulières</CardTitle>
              </CardHeader>
              <CardContent>
                <textarea
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  placeholder="Conditions de réalisation, délais, modalités de paiement..."
                  className="w-full h-32 p-3 border rounded-md resize-none"
                />
              </CardContent>
            </Card>
            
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
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button 
              onClick={() => handleSave('draft')} 
              disabled={saving}
            >
              {saving ? 'Création...' : 'Créer'}
            </Button>
          </div>
        </div>
      </DialogContent>
      
      {/* Modal Paramètres */}
      <Dialog open={showSettingsModal} onOpenChange={setShowSettingsModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Paramètres du devis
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

            {/* Affichage de la remise */}
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="show-discount" className="text-sm font-medium">
                  Afficher la remise
                </Label>
                <p className="text-xs text-muted-foreground">
                  Afficher la colonne remise dans le tableau
                </p>
              </div>
              <Switch
                id="show-discount"
                checked={showDiscount}
                onCheckedChange={setShowDiscount}
              />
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
                    .filter(tax => tax.active && (tax.applicable_documents.includes('quotes') || tax.applicable_documents.includes('invoice')))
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
                  {customTaxes.filter(tax => tax.active && tax.applicable_documents.includes('quotes')).length === 0 && (
                    <p className="text-sm text-muted-foreground italic">
                      Aucune taxe personnalisée disponible pour les devis.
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
                    <div className="text-sm font-medium text-purple-600 ml-3">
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
    </Dialog>
  );
}
