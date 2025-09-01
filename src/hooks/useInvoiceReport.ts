import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { convertToDefaultCurrency } from '@/utils/currencyConverter';

interface InvoiceReportData {
  id: string;
  invoice_number: string;
  date: string;
  client_name: string;
  total_amount: number;
  amount_paid: number;
  remaining_amount: number;
  status: string;
}

export const useInvoiceReport = (period: { start?: Date; end?: Date }) => {
  const { organization } = useAuth();

  return useQuery({
    queryKey: ['invoice-report', period.start, period.end, organization?.id],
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
          invoice_number,
          date,
          total_amount,
          amount_paid,
          status,
          currency_id,
          clients!invoices_client_id_fkey (
            name
          )
        `)
        .eq('organization_id', organization.id)
        .eq('est_annulee', false)
        .order('date', { ascending: false });

      if (period.start) {
        query = query.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        query = query.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data, error } = await query;

      // Récupérer les avoirs valides pour la même période
      let creditNotesQuery = supabase
        .from('credit_notes')
        .select('total_amount, date, status')
        .eq('organization_id', organization.id)
        .not('status', 'in', '(draft,cancelled)');

      if (period.start) {
        creditNotesQuery = creditNotesQuery.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        creditNotesQuery = creditNotesQuery.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data: creditNotesData } = await creditNotesQuery;

      if (error) {
        console.error('Erreur lors du chargement des factures:', error);
        throw error;
      }

      // Calculer le montant total des avoirs à déduire
      const totalCreditNotesAmount = creditNotesData?.reduce((sum, cn) => {
        return sum + convertToDefaultCurrency(
          Math.abs(cn.total_amount || 0),
          defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
      }, 0) || 0;

      // Calculer le revenu total avant déduction
      const totalRevenueBeforeDeduction = (data || []).reduce((sum, invoice: any) => {
        const convertedAmount = convertToDefaultCurrency(
          invoice.total_amount || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
        return sum + convertedAmount;
      }, 0);

      const deductionRatio = totalRevenueBeforeDeduction > 0 ? totalCreditNotesAmount / totalRevenueBeforeDeduction : 0;

      // Traiter les données et calculer les montants avec conversion de devise et déduction des avoirs
      return (data || []).map((invoice: any) => {
        // Convertir les montants vers la devise par défaut
        const totalAmount = convertToDefaultCurrency(
          invoice.total_amount || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );
        const amountPaid = convertToDefaultCurrency(
          invoice.amount_paid || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          exchangeRates || []
        );

        // Appliquer la déduction proportionnelle
        const adjustedTotalAmount = Math.max(0, totalAmount - (totalAmount * deductionRatio));
        const adjustedAmountPaid = Math.max(0, amountPaid - (amountPaid * deductionRatio));
        
        return {
          id: invoice.id,
          invoice_number: invoice.invoice_number || 'N/A',
          date: new Date(invoice.date).toLocaleDateString('fr-FR'),
          client_name: invoice.clients?.name || 'Client non trouvé',
          total_amount: adjustedTotalAmount,
          amount_paid: adjustedAmountPaid,
          remaining_amount: adjustedTotalAmount - adjustedAmountPaid,
          status: invoice.status
        };
      });
    },
    enabled: !!organization?.id
  });
};