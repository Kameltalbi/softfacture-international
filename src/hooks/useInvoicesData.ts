import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useInvoicesData() {
  const { organization } = useAuth();
  const queryClient = useQueryClient();

  // Function to refresh all invoice-related data
  const refreshData = () => {
    // process.env.NODE_ENV !== "production" && console.log('🔄 Refreshing invoice data...'); // 🧹 Removed in production
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
    queryClient.invalidateQueries({ queryKey: ['dashboardData'] });
    queryClient.invalidateQueries({ queryKey: ['globalSettings'] });
    queryClient.removeQueries({ queryKey: ['invoices'] });
    queryClient.removeQueries({ queryKey: ['dashboardData'] });
  };

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          *,
          clients (
            name,
            company,
            address,
            email,
            vat_number
          ),
          invoice_items (
            *,
            discount,
            discount_type
          ),
          currencies (
            code,
            symbol,
            decimal_places
          )
        `)
        .eq('organization_id', organization.id)
        .order('created_at', { ascending: false });

      // Tri personnalisé par numéro de facture (partie numérique) de Z à A
      const sortedData = data?.sort((a, b) => {
        // Les factures en brouillon (sans numéro) sont placées en premier
        if (!a.invoice_number && !b.invoice_number) {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (!a.invoice_number) return -1;
        if (!b.invoice_number) return 1;
        
        // Extraire la partie numérique du numéro de facture
        const getNumericPart = (invoiceNumber: string) => {
          const match = invoiceNumber.match(/\d+$/);
          return match ? parseInt(match[0], 10) : 0;
        };
        
        const numA = getNumericPart(a.invoice_number);
        const numB = getNumericPart(b.invoice_number);
        
        return numB - numA; // Ordre décroissant (Z à A)
      });

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Error fetching invoices:', error);
        throw error;
      }
      
      // Log pour débugger les statuts des factures
      process.env.NODE_ENV !== "production" && console.log('Factures récupérées avec statuts:', sortedData?.map(inv => ({
        number: inv.invoice_number,
        statut: inv.status,
        est_annulee: inv.est_annulee
      })));
      
      return sortedData || [];
    },
    enabled: !!organization?.id
  });

  const { data: globalSettings } = useQuery({
    queryKey: ['globalSettings', organization?.id],
    queryFn: async () => {
      if (!organization?.id) return null;
      
      const { data, error } = await supabase
        .from('global_settings')
        .select('*')
        .eq('organization_id', organization.id)
        .maybeSingle();

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération des paramètres globaux:', error);
        return null;
      }
      
      return data;
    },
    enabled: !!organization?.id
  });

  return {
    invoices,
    globalSettings,
    isLoading,
    refreshData
  };
}