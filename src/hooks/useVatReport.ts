import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { convertToDefaultCurrency } from '@/utils/currencyConverter';

interface VatReportData {
  month: string;
  monthNumber: number;
  year: number;
  totalHT: number;
  totalTTC: number;
  vatAmount: number;
  invoiceCount: number;
  vatByRate: Array<{
    rate: number;
    base: number;
    amount: number;
  }>;
}

export const useVatReport = (period: { start?: Date; end?: Date }) => {
  const { organization } = useAuth();

  return useQuery({
    queryKey: ['vat-report', period.start, period.end, organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      // Récupérer la devise par défaut et les taux de change
      const { data: defaultCurrency } = await supabase
        .from('currencies')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_primary', true)
        .single();

      const { data: exchangeRates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('organization_id', organization.id);
      let query = supabase
        .from('invoices')
        .select(`
          id,
          date,
          subtotal,
          tax_amount,
          total_amount,
          status,
          currency_id,
          invoice_items (
            tax_rate,
            total_price,
            quantity,
            unit_price
          )
        `)
        .eq('organization_id', organization.id)
        .eq('est_annulee', false)
        .neq('status', 'cancelled')
        .order('date', { ascending: true });

      if (period.start) {
        query = query.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        query = query.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data: invoices, error } = await query;

      if (error) {
        console.error('Erreur lors du chargement des données TVA:', error);
        throw error;
      }

      // Grouper par mois et calculer la TVA
      const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 
                         'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

      const monthlyData = new Map<string, VatReportData>();

      (invoices || []).forEach(invoice => {
        const invoiceDate = new Date(invoice.date);
        const monthKey = `${invoiceDate.getFullYear()}-${invoiceDate.getMonth()}`;
        
        if (!monthlyData.has(monthKey)) {
          monthlyData.set(monthKey, {
            month: monthNames[invoiceDate.getMonth()],
            monthNumber: invoiceDate.getMonth() + 1,
            year: invoiceDate.getFullYear(),
            totalHT: 0,
            totalTTC: 0,
            vatAmount: 0,
            invoiceCount: 0,
            vatByRate: []
          });
        }

        const monthData = monthlyData.get(monthKey)!;
        monthData.invoiceCount += 1;
        
        // Convertir les montants vers la devise par défaut
        const convertedSubtotal = convertToDefaultCurrency(
          invoice.subtotal || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
        const convertedTotal = convertToDefaultCurrency(
          invoice.total_amount || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
        const convertedVat = convertToDefaultCurrency(
          invoice.tax_amount || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
        
        monthData.totalHT += convertedSubtotal;
        monthData.totalTTC += convertedTotal;
        monthData.vatAmount += convertedVat;

        // Calculer la TVA par taux
        const vatRateMap = new Map<number, { base: number; amount: number }>();
        
        (invoice.invoice_items || []).forEach(item => {
          const rate = item.tax_rate || 0;
          // Convertir le montant de base vers la devise par défaut
          const baseAmount = convertToDefaultCurrency(
            item.total_price || 0,
            invoice.currency_id || defaultCurrency?.id,
            defaultCurrency?.id,
            exchangeRates || []
          );
          const vatAmountItem = baseAmount * (rate / 100);

          if (vatRateMap.has(rate)) {
            const existing = vatRateMap.get(rate)!;
            existing.base += baseAmount;
            existing.amount += vatAmountItem;
          } else {
            vatRateMap.set(rate, {
              base: baseAmount,
              amount: vatAmountItem
            });
          }
        });

        // Convertir en array et ajouter aux données du mois
        const existingRates = new Map(monthData.vatByRate.map(v => [v.rate, v]));
        
        vatRateMap.forEach((vatData, rate) => {
          if (existingRates.has(rate)) {
            const existing = existingRates.get(rate)!;
            existing.base += vatData.base;
            existing.amount += vatData.amount;
          } else {
            monthData.vatByRate.push({
              rate,
              base: vatData.base,
              amount: vatData.amount
            });
          }
        });
      });

      // Trier les taux de TVA par taux croissant pour chaque mois
      Array.from(monthlyData.values()).forEach(monthData => {
        monthData.vatByRate.sort((a, b) => a.rate - b.rate);
      });

      return Array.from(monthlyData.values()).sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.monthNumber - b.monthNumber;
      });
    },
    enabled: !!organization?.id
  });
};