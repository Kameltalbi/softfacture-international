import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { PaymentModal } from '@/components/modals/PaymentModal';
import { RecouvrementActionsMenu } from '@/components/recouvrement/RecouvrementActionsMenu';
import { usePayments } from '@/hooks/usePayments';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Calendar, CreditCard, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const Recouvrement = () => {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [allInvoicesStats, setAllInvoicesStats] = useState({
    totalInvoices: 0,
    totalOutstanding: 0,
    totalPaid: 0,
    fullyPaid: 0
  });

  const { invoices, loading, fetchInvoicesWithPayments, createPayment } = usePayments();
  const { toast } = useToast();

  // Fonction pour récupérer toutes les factures et calculer les statistiques
  const fetchAllInvoicesStats = async (selectedMonth?: string, selectedYear?: number) => {
    try {
      let query = supabase
        .from('invoices')
        .select(`
          id,
          total_amount,
          amount_paid,
          currency_id,
          currencies(code, symbol, name, decimal_places)
        `);

      // Appliquer les mêmes filtres de date
      if (selectedMonth && selectedMonth !== 'all') {
        const year = selectedYear || new Date().getFullYear();
        const monthNum = parseInt(selectedMonth);
        const startDate = `${year}-${selectedMonth.padStart(2, '0')}-01`;
        const lastDayOfMonth = new Date(year, monthNum, 0).getDate(); // monthNum déjà 1-indexé
        const endDate = `${year}-${selectedMonth.padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`;
        console.log(`Stats - Filtrage par mois: ${startDate} à ${endDate} (Mois ${selectedMonth}/${year})`);
        query = query.gte('date', startDate).lte('date', endDate);
      } else if (selectedYear) {
        const startDate = `${selectedYear}-01-01`;
        const endDate = `${selectedYear}-12-31`;
        console.log(`Stats - Filtrage par année: ${startDate} à ${endDate}`);
        query = query.gte('date', startDate).lte('date', endDate);
      } else {
        console.log('Stats - Aucun filtre de date appliqué');
      }

      const { data, error } = await query;
      if (error) throw error;

      const allInvoices = data?.map(invoice => ({
        total_amount: invoice.total_amount,
        amount_paid: invoice.amount_paid || 0,
        remaining_balance: invoice.total_amount - (invoice.amount_paid || 0),
        currency: (invoice.currencies as any) || { code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 }
      })) || [];

      // Calculer les statistiques
      const stats = {
        totalInvoices: allInvoices.length,
        totalOutstanding: allInvoices.reduce((sum, inv) => {
          const convertedAmount = convertToPrimaryCurrency(inv.remaining_balance, inv.currency.code);
          return sum + convertedAmount;
        }, 0),
        totalPaid: allInvoices.reduce((sum, inv) => {
          const convertedAmount = convertToPrimaryCurrency(inv.amount_paid, inv.currency.code);
          return sum + convertedAmount;
        }, 0),
        fullyPaid: allInvoices.filter(inv => inv.remaining_balance <= 0).length
      };
      
      setAllInvoicesStats(stats);
    } catch (error) {
      console.error('Erreur lors du calcul des statistiques:', error);
    }
  };

  // 🔧 Handler pour afficher l'historique des paiements
  const handleViewPaymentHistory = async (invoice: any) => {
    try {
      const { data: payments, error } = await supabase
        .from('payments')
        .select('*')
        .eq('invoice_id', invoice.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // 🚀 Afficher les paiements dans une notification
      if (payments && payments.length > 0) {
        const paymentSummary = payments
          .map(p => `${p.amount}€ - ${p.payment_method} (${new Date(p.created_at).toLocaleDateString()})`)
          .join('\n');
        
        toast({
          title: `Historique des paiements - ${invoice.invoice_number}`,
          description: paymentSummary,
          duration: 5000,
        });
      } else {
        toast({
          title: "Aucun paiement",
          description: `Aucun paiement enregistré pour la facture ${invoice.invoice_number}`,
        });
      }
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur récupération historique:', error);
      toast({
        title: "Erreur",
        description: 'Erreur lors de la récupération de l\'historique des paiements',
        variant: "destructive",
      });
    }
  };
  const { currency, exchangeRates } = useCurrency();

  // Fonction pour convertir un montant vers la devise principale
  const convertToPrimaryCurrency = (amount: number, fromCurrencyCode: string): number => {
    if (fromCurrencyCode === currency.code) {
      return amount; // Déjà dans la devise principale
    }

    // Chercher le taux de change direct
    const directRate = exchangeRates.find(
      rate => rate.from_currency_code === fromCurrencyCode && rate.to_currency_code === currency.code
    );
    
    if (directRate) {
      return amount * directRate.rate;
    }

    // Chercher le taux inverse
    const inverseRate = exchangeRates.find(
      rate => rate.from_currency_code === currency.code && rate.to_currency_code === fromCurrencyCode
    );
    
    if (inverseRate) {
      return amount / inverseRate.rate;
    }

    // Si aucun taux trouvé, retourner le montant original
    process.env.NODE_ENV !== "production" && console.warn(`Aucun taux de change trouvé pour ${fromCurrencyCode} -> ${currency.code}`);
    return amount;
  };

  const months = [
    { value: '1', label: 'Janvier' },
    { value: '2', label: 'Février' },
    { value: '3', label: 'Mars' },
    { value: '4', label: 'Avril' },
    { value: '5', label: 'Mai' },
    { value: '6', label: 'Juin' },
    { value: '7', label: 'Juillet' },
    { value: '8', label: 'Août' },
    { value: '9', label: 'Septembre' },
    { value: '10', label: 'Octobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Décembre' }
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 4 }, (_, i) => currentYear + i);

  const formatCurrency = (amount: number, invoiceCurrency?: { symbol: string; decimal_places: number }) => {
    const currencyToUse = invoiceCurrency || currency;
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: currencyToUse.decimal_places,
      maximumFractionDigits: currencyToUse.decimal_places,
    }).format(amount) + ' ' + currencyToUse.symbol;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const getStatusBadge = (status: string, remainingBalance: number) => {
    if (remainingBalance <= 0) {
      return <Badge className="bg-success text-success-foreground">Payée</Badge>;
    } else if (status === 'partially_paid') {
      return <Badge variant="secondary" className="bg-orange-100 text-orange-800">Partiel</Badge>;
    } else {
      return <Badge variant="destructive">Non payée</Badge>;
    }
  };

  // Filtrage automatique lors du changement de sélection
  useEffect(() => {
    const monthToUse = selectedMonth === 'all' ? undefined : selectedMonth;
    fetchInvoicesWithPayments(monthToUse, selectedYear);
    fetchAllInvoicesStats(monthToUse, selectedYear);
  }, [selectedMonth, selectedYear]);

  const handleAddPayment = async (paymentData: any) => {
    const success = await createPayment(paymentData);
    if (success) {
      setShowPaymentModal(false);
      setSelectedInvoice(null);
      // Re-appliquer les filtres actuels
      const monthToUse = selectedMonth === 'all' ? undefined : selectedMonth;
      fetchInvoicesWithPayments(monthToUse, selectedYear);
      fetchAllInvoicesStats(monthToUse, selectedYear);
    }
  };

  const handleFullPayment = async (invoice: any, method: 'cheque' | 'virement' | 'especes' | 'carte' | 'prelevement') => {
    const paymentData = {
      invoice_id: invoice.id,
      amount: invoice.remaining_balance,
      payment_method: method,
      payment_date: new Date().toISOString().split('T')[0],
      notes: `Paiement total par ${method}`
    };
    
    const success = await createPayment(paymentData);
    if (success) {
      // Re-appliquer les filtres actuels
      const monthToUse = selectedMonth === 'all' ? undefined : selectedMonth;
      fetchInvoicesWithPayments(monthToUse, selectedYear);
      fetchAllInvoicesStats(monthToUse, selectedYear);
    }
  };

  const handleExport = () => {
    if (invoices.length === 0) return;

    const csvData = [
      ['Numéro facture', 'Client', 'Date', 'Montant total', 'Montant payé', 'Solde restant', 'Statut'],
      ...invoices.map(invoice => [
        invoice.invoice_number,
        invoice.client_name,
        formatDate(invoice.date),
        invoice.total_amount.toFixed(2),
        invoice.amount_paid.toFixed(2),
        invoice.remaining_balance.toFixed(2),
        invoice.remaining_balance <= 0 ? 'Payée' : invoice.status === 'partially_paid' ? 'Partiel' : 'Non payée'
      ])
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recouvrement_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement du recouvrement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Recouvrement</h1>
            <p className="text-muted-foreground">Gérez les paiements de vos factures</p>
          </div>
          
          <Button onClick={handleExport} variant="outline">
            <Download size={16} className="mr-2" />
            Exporter
          </Button>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Factures</p>
                  <p className="text-2xl font-bold text-foreground">{allInvoicesStats.totalInvoices}</p>
                </div>
                <CreditCard className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">À recouvrer*</p>
                  <p className="text-2xl font-bold text-destructive">{formatCurrency(allInvoicesStats.totalOutstanding)}</p>
                </div>
                <Calendar className="h-8 w-8 text-destructive" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Encaissé*</p>
                  <p className="text-2xl font-bold text-success">{formatCurrency(allInvoicesStats.totalPaid)}</p>
                </div>
                <CreditCard className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Réglées</p>
                  <p className="text-2xl font-bold text-success">{allInvoicesStats.fullyPaid}</p>
                </div>
                <Calendar className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Note sur les devises */}
        <div className="text-xs text-muted-foreground text-center">
          * Les totaux sont exprimés en {currency.name} ({currency.symbol}). Les factures individuelles sont affichées dans leur devise d'origine.
        </div>

        {/* Filtres */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Filtres</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Mois d'émission</label>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger>
                    <SelectValue placeholder="Tous les mois" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les mois</SelectItem>
                    {months.map(month => (
                      <SelectItem key={month.value} value={month.value}>
                        {month.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Année</label>
                <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(year => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tableau des factures */}
        <Card>
          <CardHeader>
            <CardTitle>Suivi des factures</CardTitle>
            <CardDescription>
              {invoices.length} facture(s) - {invoices.filter(inv => inv.remaining_balance <= 0).length} payée(s), {invoices.filter(inv => inv.remaining_balance > 0).length} à recouvrer
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Numéro</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Montant total</TableHead>
                  <TableHead>Montant payé</TableHead>
                  <TableHead>Solde restant</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => {
                  const isPaid = invoice.remaining_balance <= 0;
                  return (
                    <TableRow 
                      key={invoice.id} 
                      className={`hover:bg-muted/50 ${isPaid ? 'bg-success/5 opacity-75' : ''}`}
                    >
                      <TableCell>
                        <span className={`font-medium ${isPaid ? 'text-success' : ''}`}>
                          {invoice.invoice_number}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${isPaid ? 'text-muted-foreground' : ''}`}>
                          {invoice.client_name}
                        </span>
                      </TableCell>
                      <TableCell className={isPaid ? 'text-muted-foreground' : ''}>
                        {formatDate(invoice.date)}
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${isPaid ? 'text-muted-foreground' : ''}`}>
                          {formatCurrency(invoice.total_amount, invoice.currency)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className={`text-sm font-medium ${isPaid ? 'text-success' : ''}`}>
                              {formatCurrency(invoice.amount_paid, invoice.currency)}
                            </span>
                            <span className={`text-xs ${isPaid ? 'text-success' : 'text-muted-foreground'}`}>
                              {invoice.payment_progress.toFixed(0)}%
                            </span>
                          </div>
                          <Progress 
                            value={invoice.payment_progress} 
                            className={`h-2 ${isPaid ? '' : ''}`}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${invoice.remaining_balance > 0 ? 'text-destructive' : 'text-success'}`}>
                          {formatCurrency(invoice.remaining_balance, invoice.currency)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(invoice.status, invoice.remaining_balance)}
                      </TableCell>
                      <TableCell className="text-right">
                        {!isPaid ? (
                          <RecouvrementActionsMenu
                            invoice={invoice}
                            onAddPayment={() => {
                              setSelectedInvoice(invoice);
                              setShowPaymentModal(true);
                            }}
                            onFullPaymentCheque={() => handleFullPayment(invoice, 'cheque')}
                            onFullPaymentVirement={() => handleFullPayment(invoice, 'virement')}
                            onFullPaymentEspeces={() => handleFullPayment(invoice, 'especes')}
                            onFullPaymentCarte={() => handleFullPayment(invoice, 'carte')}
                            onFullPaymentPrelevement={() => handleFullPayment(invoice, 'prelevement')}
                            onViewHistory={() => {
                              handleViewPaymentHistory(invoice);
                            }}
                          />
                        ) : (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewPaymentHistory(invoice)}
                            className="text-success hover:text-success"
                          >
                            Voir historique
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {invoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Aucune facture trouvée
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal de paiement */}
        <PaymentModal
          open={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedInvoice(null);
          }}
          invoice={selectedInvoice ? {
            id: selectedInvoice.id,
            number: selectedInvoice.invoice_number,
            amount: selectedInvoice.total_amount,
            paidAmount: selectedInvoice.amount_paid
          } : undefined}
          onSave={handleAddPayment}
        />
      </div>
    </div>
  );
};

export default Recouvrement;