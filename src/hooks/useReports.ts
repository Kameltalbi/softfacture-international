import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCurrency } from '@/contexts/CurrencyContext';
import { convertToDefaultCurrency } from '@/utils/currencyConverter';

export function useProductRevenueReport(period: { start?: Date; end?: Date }) {
  const { organization } = useAuth();
  const { currency, exchangeRates } = useCurrency();

  return useQuery({
    queryKey: ['productRevenueReport', organization?.id, period.start, period.end],
    queryFn: async () => {
      if (!organization?.id) return [];

      process.env.NODE_ENV !== "production" && console.log('Fetching product revenue report for organization:', organization.id);
      process.env.NODE_ENV !== "production" && console.log('Period:', period);

      // Récupérer la devise par défaut
      const { data: defaultCurrency } = await supabase
        .from('currencies')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_primary', true)
        .single();

      // Récupérer les factures avec leurs montants nets (même logique que le dashboard)
      let query = supabase
        .from('invoices')
        .select(`
          id,
          date,
          status,
          total_amount,
          tax_amount,
          currency_id,
          est_annulee
        `)
        .eq('organization_id', organization.id)
        .neq('est_annulee', true)
        .neq('status', 'cancelled');

      // Filtrer par période si spécifiée
      if (period.start) {
        query = query.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        query = query.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data: invoicesData, error } = await query;

      // Récupérer les avoirs valides pour la même période pour déduction
      let creditNotesQuery = supabase
        .from('credit_notes')
        .select(`
          total_amount,
          date,
          status
        `)
        .eq('organization_id', organization.id)
        .not('status', 'in', '(draft,cancelled)');

      // Filtrer les avoirs par la même période
      if (period.start) {
        creditNotesQuery = creditNotesQuery.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        creditNotesQuery = creditNotesQuery.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data: creditNotesData } = await creditNotesQuery;
      
      process.env.NODE_ENV !== "production" && console.log('Query result:', { data: invoicesData, error });
      
      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Error fetching invoices:', error);
        throw error;
      }

      if (!invoicesData || invoicesData.length === 0) {
        return [];
      }

      // Récupérer les taux de change
      const { data: rates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('organization_id', organization.id);

      // Calculer le montant total des avoirs valides à déduire
      const totalCreditNotesAmount = creditNotesData?.reduce((sum, cn) => {
        return sum + convertToDefaultCurrency(
          Math.abs(cn.total_amount || 0),
          defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
      }, 0) || 0;

      // Calculer le total HT pour toutes les factures (même logique que le dashboard)
      let totalRevenueHT = 0;
      let totalRevenueTTC = 0;
      
      invoicesData.forEach(invoice => {
        // Utiliser la même logique que le dashboard : total_amount - tax_amount
        const netAmountHT = (invoice.total_amount || 0) - (invoice.tax_amount || 0);
        const netAmountTTC = invoice.total_amount || 0;
        
        // Convertir vers la devise par défaut
        const convertedHT = convertToDefaultCurrency(
          netAmountHT,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        const convertedTTC = convertToDefaultCurrency(
          netAmountTTC,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        
        totalRevenueHT += convertedHT;
        totalRevenueTTC += convertedTTC;
      });

      // Pour le rapport par produit, on affiche une entrée unique "Chiffre d'affaires total"
      const result = [{
        name: "Chiffre d'affaires total",
        quantity: invoicesData.length, // Nombre de factures
        totalHT: totalRevenueHT,
        totalTTC: totalRevenueTTC
      }];

      // Appliquer la déduction des avoirs (même logique que le dashboard)
      const deductionRatio = totalRevenueHT > 0 ? totalCreditNotesAmount / totalRevenueHT : 0;
      
      const finalResult = result.map(item => ({
        ...item,
        totalHT: Math.max(0, item.totalHT - (item.totalHT * deductionRatio)),
        totalTTC: Math.max(0, item.totalTTC - (item.totalTTC * deductionRatio))
      }));

      process.env.NODE_ENV !== "production" && console.log('Final result with credit notes deduction:', finalResult);
      process.env.NODE_ENV !== "production" && console.log('Total credit notes deducted:', totalCreditNotesAmount);
      process.env.NODE_ENV !== "production" && console.log('Dashboard comparison - Total HT:', finalResult[0]?.totalHT);
      
      return finalResult;
    },
    enabled: !!organization?.id
  });
}

export function useProductRankingReport(period: { start?: Date; end?: Date }) {
  const { organization } = useAuth();

  return useQuery({
    queryKey: ['productRankingReport', organization?.id, period.start, period.end],
    queryFn: async () => {
      if (!organization?.id) return [];

      // Récupérer la devise par défaut
      const { data: defaultCurrency } = await supabase
        .from('currencies')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_primary', true)
        .single();

      let query = supabase
        .from('invoice_items')
        .select(`
          description,
          quantity,
          total_price,
          tax_rate,
          invoices!inner (
            date,
            status,
            organization_id,
            use_vat,
            currency_id,
            est_annulee,
            status
          )
        `)
        .eq('invoices.organization_id', organization.id)
        .eq('invoices.est_annulee', false);

      if (period.start) {
        query = query.gte('invoices.date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        query = query.lte('invoices.date', period.end.toISOString().split('T')[0]);
      }

      const { data, error } = await query;
      if (error) throw error;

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

      // Récupérer les taux de change
      const { data: rates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('organization_id', organization.id);

      // Calculer le montant total des avoirs à déduire
      const totalCreditNotesAmount = creditNotesData?.reduce((sum, cn) => {
        return sum + convertToDefaultCurrency(
          Math.abs(cn.total_amount || 0),
          defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
      }, 0) || 0;

      const productMap = new Map();
      
      data?.forEach(item => {
        const productName = item.description;
        const vatMultiplier = item.invoices.use_vat ? (1 + item.tax_rate / 100) : 1;
        
        // Convertir le montant vers la devise par défaut
        const convertedAmount = convertToDefaultCurrency(
          Number(item.total_price),
          item.invoices.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        const convertedTotalHT = convertedAmount;
        const convertedTotalTTC = convertedAmount * vatMultiplier;
        
        if (productMap.has(productName)) {
          const existing = productMap.get(productName);
          existing.quantity += item.quantity;
          existing.totalHT += convertedTotalHT;
          existing.totalTTC += convertedTotalTTC;
        } else {
          productMap.set(productName, {
            name: productName,
            quantity: item.quantity,
            totalHT: convertedTotalHT,
            totalTTC: convertedTotalTTC
          });
        }
      });

      // Calculer le ratio de déduction et l'appliquer
      const totalRevenueBeforeDeduction = Array.from(productMap.values()).reduce((sum, product) => sum + product.totalHT, 0);
      const deductionRatio = totalRevenueBeforeDeduction > 0 ? totalCreditNotesAmount / totalRevenueBeforeDeduction : 0;

      // Appliquer la déduction proportionnelle
      const result = Array.from(productMap.values()).map(product => ({
        ...product,
        totalHT: Math.max(0, product.totalHT - (product.totalHT * deductionRatio)),
        totalTTC: Math.max(0, product.totalTTC - (product.totalTTC * deductionRatio))
      })).sort((a, b) => b.totalHT - a.totalHT);

      return result;
    },
    enabled: !!organization?.id
  });
}

export function useMonthlyRevenueReport(year: number) {
  const { organization } = useAuth();

  return useQuery({
    queryKey: ['monthlyRevenueReport', organization?.id, year],
    queryFn: async () => {
      if (!organization?.id) return [];

      process.env.NODE_ENV !== "production" && console.log('Fetching monthly revenue for year:', year, 'organization:', organization.id);

      // Récupérer la devise par défaut
      const { data: defaultCurrency } = await supabase
        .from('currencies')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_primary', true)
        .single();

      const { data, error } = await supabase
        .from('invoices')
        .select('date, subtotal, total_amount, use_vat, currency_id')
        .eq('organization_id', organization.id)
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
        .neq('est_annulee', true)
        .neq('status', 'cancelled');

      // Récupérer les avoirs valides pour la même année
      const { data: creditNotesData } = await supabase
        .from('credit_notes')
        .select('total_amount, date, status')
        .eq('organization_id', organization.id)
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
        .not('status', 'in', '(draft,cancelled)');

      process.env.NODE_ENV !== "production" && console.log('Monthly revenue query result:', { data, error });

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Error fetching monthly revenue:', error);
        throw error;
      }

      // Récupérer les taux de change
      const { data: rates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('organization_id', organization.id);

      // Calculer le montant total des avoirs à déduire
      const totalCreditNotesAmount = creditNotesData?.reduce((sum, cn) => {
        return sum + convertToDefaultCurrency(
          Math.abs(cn.total_amount || 0),
          defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
      }, 0) || 0;

      // Créer un tableau pour les 12 mois
      const months = [
        'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
        'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'
      ];

      const monthlyData = months.map((month, index) => ({
        month,
        totalHT: 0,
        totalTTC: 0
      }));

      data?.forEach(invoice => {
        const invoiceDate = new Date(invoice.date);
        const monthIndex = invoiceDate.getMonth();
        
        // Convertir les montants vers la devise par défaut
        const convertedSubtotal = convertToDefaultCurrency(
          Number(invoice.subtotal) || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        const convertedTotal = convertToDefaultCurrency(
          Number(invoice.total_amount) || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        
        monthlyData[monthIndex].totalHT += convertedSubtotal;
        monthlyData[monthIndex].totalTTC += convertedTotal;
      });

      // Calculer le revenu total avant déduction
      const totalRevenueBeforeDeduction = monthlyData.reduce((sum, month) => sum + month.totalHT, 0);
      const deductionRatio = totalRevenueBeforeDeduction > 0 ? totalCreditNotesAmount / totalRevenueBeforeDeduction : 0;

      // Appliquer la déduction proportionnelle à chaque mois
      const finalMonthlyData = monthlyData.map(month => ({
        ...month,
        totalHT: Math.max(0, month.totalHT - (month.totalHT * deductionRatio)),
        totalTTC: Math.max(0, month.totalTTC - (month.totalTTC * deductionRatio))
      }));

      process.env.NODE_ENV !== "production" && console.log('Final monthly data with credit notes deduction:', finalMonthlyData);
      return finalMonthlyData;
    },
    enabled: !!organization?.id
  });
}

export function useClientRevenueReport(period: { start?: Date; end?: Date }) {
  const { organization } = useAuth();

  return useQuery({
    queryKey: ['clientRevenueReport', organization?.id, period.start, period.end],
    queryFn: async () => {
      if (!organization?.id) return [];

      // Récupérer la devise par défaut
      const { data: defaultCurrency } = await supabase
        .from('currencies')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_primary', true)
        .single();

      let query = supabase
        .from('invoices')
        .select(`
          total_amount,
          amount_paid,
          status,
          date,
          currency_id,
          est_annulee,
          status,
          clients!inner (
            name,
            company
          )
        `)
        .eq('organization_id', organization.id)
        .neq('est_annulee', true)
        .neq('status', 'cancelled');

      if (period.start) {
        query = query.gte('date', period.start.toISOString().split('T')[0]);
      }
      if (period.end) {
        query = query.lte('date', period.end.toISOString().split('T')[0]);
      }

      const { data, error } = await query;
      if (error) throw error;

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

      // Récupérer les taux de change
      const { data: rates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('organization_id', organization.id);

      // Calculer le montant total des avoirs à déduire
      const totalCreditNotesAmount = creditNotesData?.reduce((sum, cn) => {
        return sum + convertToDefaultCurrency(
          Math.abs(cn.total_amount || 0),
          defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
      }, 0) || 0;

      const clientMap = new Map();
      
      data?.forEach(invoice => {
        // Utiliser le nom de l'entreprise s'il existe, sinon le nom du contact
        const clientName = invoice.clients.company || invoice.clients.name;
        
        // Convertir les montants vers la devise par défaut
        const convertedTotalAmount = convertToDefaultCurrency(
          Number(invoice.total_amount) || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        const convertedPaidAmount = convertToDefaultCurrency(
          Number(invoice.amount_paid) || 0,
          invoice.currency_id || defaultCurrency?.id,
          defaultCurrency?.id,
          rates || []
        );
        const convertedDueAmount = convertedTotalAmount - convertedPaidAmount;

        if (clientMap.has(clientName)) {
          const existing = clientMap.get(clientName);
          existing.invoiceCount += 1;
          existing.totalAmount += convertedTotalAmount;
          existing.paidAmount += convertedPaidAmount;
          existing.dueAmount += convertedDueAmount;
        } else {
          clientMap.set(clientName, {
            name: clientName,
            invoiceCount: 1,
            totalAmount: convertedTotalAmount,
            paidAmount: convertedPaidAmount,
            dueAmount: convertedDueAmount
          });
        }
      });

      // Calculer le revenu total avant déduction
      const totalRevenueBeforeDeduction = Array.from(clientMap.values()).reduce((sum, client) => sum + client.totalAmount, 0);
      const deductionRatio = totalRevenueBeforeDeduction > 0 ? totalCreditNotesAmount / totalRevenueBeforeDeduction : 0;

      // Appliquer la déduction proportionnelle à chaque client
      const result = Array.from(clientMap.values()).map(client => ({
        ...client,
        totalAmount: Math.max(0, client.totalAmount - (client.totalAmount * deductionRatio)),
        paidAmount: Math.max(0, client.paidAmount - (client.paidAmount * deductionRatio)),
        dueAmount: Math.max(0, client.dueAmount - (client.dueAmount * deductionRatio))
      })).sort((a, b) => b.totalAmount - a.totalAmount);

      return result;
    },
    enabled: !!organization?.id
  });
}