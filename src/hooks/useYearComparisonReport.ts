import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface YearComparisonData {
  month: string;
  monthNumber: number;
  currentYear: number;
  previousYear: number;
  growth: number;
}

export const useYearComparisonReport = (selectedYear: number) => {
  return useQuery({
    queryKey: ['year-comparison-report', selectedYear],
    queryFn: async () => {
      const currentYearStart = new Date(selectedYear, 0, 1);
      const currentYearEnd = new Date(selectedYear, 11, 31);
      const previousYearStart = new Date(selectedYear - 1, 0, 1);
      const previousYearEnd = new Date(selectedYear - 1, 11, 31);

      // Récupérer les factures de l'année courante (incluant toutes les factures validées)
      const { data: currentYearInvoices, error: currentError } = await supabase
        .from('invoices')
        .select('date, total_amount, status')
        .gte('date', currentYearStart.toISOString().split('T')[0])
        .lte('date', currentYearEnd.toISOString().split('T')[0])
        .eq('est_annulee', false);

      // Récupérer les factures de l'année précédente (incluant toutes les factures validées)
      const { data: previousYearInvoices, error: previousError } = await supabase
        .from('invoices')
        .select('date, total_amount, status')
        .gte('date', previousYearStart.toISOString().split('T')[0])
        .lte('date', previousYearEnd.toISOString().split('T')[0])
        .eq('est_annulee', false);

      if (currentError) {
        console.error('Erreur lors du chargement des factures de l\'année courante:', currentError);
        throw currentError;
      }

      if (previousError) {
        console.error('Erreur lors du chargement des factures de l\'année précédente:', previousError);
        throw previousError;
      }

      // Debug: afficher les factures récupérées
      console.log(`Factures ${selectedYear}:`, currentYearInvoices?.length || 0);
      console.log(`Factures ${selectedYear - 1}:`, previousYearInvoices?.length || 0);
      
      if (currentYearInvoices && currentYearInvoices.length > 0) {
        console.log('Exemple facture 2025:', currentYearInvoices[0]);
        console.log('Statuts des factures 2025:', [...new Set(currentYearInvoices.map(f => f.status))]);
      }

      // Grouper par mois et calculer les totaux
      const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 
                         'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

      const monthlyData: YearComparisonData[] = [];

      for (let month = 0; month < 12; month++) {
        // Filtrer et calculer pour l'année courante (toutes les factures validées)
        const currentMonthInvoices = (currentYearInvoices || [])
          .filter(invoice => {
            const invoiceDate = new Date(invoice.date);
            return invoiceDate.getMonth() === month;
          });
        
        const currentMonthTotal = currentMonthInvoices
          .reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0);

        // Filtrer et calculer pour l'année précédente (toutes les factures validées)
        const previousMonthInvoices = (previousYearInvoices || [])
          .filter(invoice => {
            const invoiceDate = new Date(invoice.date);
            return invoiceDate.getMonth() === month;
          });
        
        const previousMonthTotal = previousMonthInvoices
          .reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0);

        // Debug pour janvier à juin si on a des données
        if (month < 6 && (currentMonthTotal > 0 || previousMonthTotal > 0)) {
          console.log(`${monthNames[month]} ${selectedYear}: ${currentMonthTotal}, ${monthNames[month]} ${selectedYear-1}: ${previousMonthTotal}`);
        }

        // Calculer la croissance
        let growth = 0;
        if (previousMonthTotal > 0) {
          growth = ((currentMonthTotal - previousMonthTotal) / previousMonthTotal) * 100;
        } else if (currentMonthTotal > 0) {
          growth = 100; // Croissance infinie si on passe de 0 à quelque chose
        }

        monthlyData.push({
          month: monthNames[month],
          monthNumber: month + 1,
          currentYear: currentMonthTotal,
          previousYear: previousMonthTotal,
          growth: growth
        });
      }

      return monthlyData;
    },
    enabled: true
  });
};