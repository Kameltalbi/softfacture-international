import { useState } from 'react';
import { InvoiceModal } from '@/components/modals/InvoiceModal';
import { InvoicesHeader } from '@/components/invoices/InvoicesHeader';
import { InvoicesFilters } from '@/components/invoices/InvoicesFilters';
import { InvoicesStats } from '@/components/invoices/InvoicesStats';
import { InvoicesTable } from '@/components/invoices/InvoicesTable';
import { useInvoicesData } from '@/hooks/useInvoicesData';
import { useInvoicesActions } from '@/hooks/useInvoicesActions';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCustomTaxes } from '@/hooks/useCustomTaxes';
import { useAuth } from '@/hooks/useAuth';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Invoice } from '@/types/invoice';

export default function Invoices() {
  const { customTaxes } = useCustomTaxes();
  const { organization } = useAuth();
  const { currency } = useCurrency();
  const { toast } = useToast();
  const { invoices, globalSettings, isLoading } = useInvoicesData();
  const {
    handleSaveInvoice,
    handleDuplicateInvoice,
    handleChangeInvoiceStatus,
    handleSignInvoice,
    handlePaymentRecorded,
    handleEmailSent
  } = useInvoicesActions();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  
  // États pour gérer les paramètres dynamiques du PDF
  const [activeInvoiceData, setActiveInvoiceData] = useState<any>(null);
  const [activeInvoiceSettings, setActiveInvoiceSettings] = useState<any>(null);
  
  // Date filters
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1); // Current month
  
  // Generate available years (from 2024 to 3 years forward from current year)
  const currentYear = currentDate.getFullYear();
  const availableYears = Array.from({ length: Math.max(currentYear, 2025) - 2023 + 3 }, (_, i) => 2024 + i);

  const filteredInvoices = invoices.filter(invoice => {
    // Toutes les factures ont maintenant une date et un statut
    if (!invoice.date) {
      const matchesSearch = (invoice.clients?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (invoice.invoice_number || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      // Si on fait une recherche spécifique, vérifier si ça correspond
      if (searchTerm.trim() !== '') {
        return matchesSearch;
      }
      
      // Sinon, afficher toutes les factures en brouillon
      return true;
    }
    
    // Pour les factures avec date, appliquer les filtres normaux
    const invoiceDate = new Date(invoice.date);
    const matchesSearch = (invoice.clients?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (invoice.invoice_number || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesYear = invoiceDate.getFullYear() === selectedYear;
    const matchesMonth = invoiceDate.getMonth() + 1 === selectedMonth;
    
    // Appliquer toujours les filtres de date ET de recherche
    if (searchTerm.trim() !== '') {
      return matchesSearch && matchesYear && matchesMonth;
    }
    
    // Sinon, appliquer seulement les filtres de date
    return matchesYear && matchesMonth;
  });

  const handleNewInvoice = () => {
    setEditingInvoice(null);
    setShowInvoiceModal(true);
  };

  const handleEditInvoice = (invoice: any) => {
    // Mapper les données de la facture pour correspondre à ce que le modal attend
    const mappedInvoice = {
      ...invoice,
      number: invoice.invoice_number,
      client: invoice.clients,
      subject: invoice.subject, // Ajouter le mapping du subject
      items: invoice.invoice_items?.map((item: any) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        vatRate: item.tax_rate,
        discount: 0,
        total: item.total_price,
        productId: item.product_id
      })) || [],
      dueDate: invoice.due_date,
      invoiceSettings: {
        useVat: invoice.use_vat ?? true,
        customTaxesUsed: invoice.custom_taxes_used || [],
        hasAdvance: invoice.has_advance ?? false,
        advanceAmount: invoice.advance_amount || 0,
        currencyId: invoice.currency_id,
        useDiscount: true,
        salesChannel: invoice.sales_channel || 'local'
      }
    };
    
    setEditingInvoice(mappedInvoice);
    setShowInvoiceModal(true);
  };

  const handleCancelInvoice = async (invoice: any) => {
    try {
      const { error } = await supabase.rpc('cancel_invoice', {
        invoice_id: invoice.id,
        motif: 'Facture annulée depuis l\'interface'
      });

      if (error) throw error;
      toast({
        title: "Succès",
        description: "Facture annulée avec succès"
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de l\'annulation:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de l'annulation de la facture",
        variant: "destructive"
      });
    }
  };

  const handleInvoiceSave = async (invoiceData: any) => {
    await handleSaveInvoice(invoiceData, editingInvoice);
    setShowInvoiceModal(false);
  };

  // Fonction pour gérer l'ouverture du menu d'actions avec les bons paramètres
  const handleOpenInvoiceActions = (invoice: any, settings: any) => {
    setActiveInvoiceData(invoice);
    setActiveInvoiceSettings(settings);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F9FA] p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement des factures...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-neutral-50 min-h-screen">
      <InvoicesHeader onNewInvoice={handleNewInvoice} />
      
      <InvoicesFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        availableYears={availableYears}
      />

      <InvoicesStats invoices={filteredInvoices} />

      <InvoicesTable
        invoices={filteredInvoices}
        customTaxes={customTaxes}
        organization={organization}
        globalSettings={globalSettings}
        currency={currency}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onEditInvoice={handleEditInvoice}
        onDuplicateInvoice={handleDuplicateInvoice}
        onCancelInvoice={handleCancelInvoice}
        onChangeStatus={(invoice, status) => handleChangeInvoiceStatus(invoice, status)}
        onSignInvoice={handleSignInvoice}
        onPaymentRecorded={handlePaymentRecorded}
        onEmailSent={handleEmailSent}
        onPreviewInvoice={handleOpenInvoiceActions}
      />

        <InvoiceModal
          open={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          invoice={editingInvoice}
          onSave={handleInvoiceSave}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
        />
    </div>
  );
}