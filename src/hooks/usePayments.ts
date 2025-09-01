import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference?: string;
  notes?: string;
  created_at: string;
}

export interface InvoiceWithPayments {
  id: string;
  invoice_number: string;
  client_id: string;
  client_name: string;
  date: string;
  total_amount: number;
  amount_paid: number;
  status: string;
  remaining_balance: number;
  payment_progress: number;
  currency: {
    code: string;
    symbol: string;
    name: string;
    decimal_places: number;
  };
}

export const usePayments = () => {
  const [invoices, setInvoices] = useState<InvoiceWithPayments[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchInvoicesWithPayments = async (selectedMonth?: string, selectedYear?: number) => {
    try {
      setLoading(true);
      
       let query = supabase
        .from('invoices')
        .select(`
          id,
          invoice_number,
          client_id,
          date,
          total_amount,
          amount_paid,
          status,
          currency_id,
          clients!inner(name, company),
          currencies(code, symbol, name, decimal_places)
        `);

      // Ajouter les filtres de date si spécifiés
      if (selectedMonth && selectedMonth !== 'all') {
        const year = selectedYear || new Date().getFullYear();
        const monthNum = parseInt(selectedMonth);
        
        // Calculer correctement les dates de début et fin de mois
        const startDate = `${year}-${selectedMonth.padStart(2, '0')}-01`;
        const lastDayOfMonth = new Date(year, monthNum, 0).getDate(); // monthNum déjà 1-indexé, donc +1 automatique
        const endDate = `${year}-${selectedMonth.padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`;
        
        console.log(`Filtrage par mois: ${startDate} à ${endDate} (Mois ${selectedMonth}/${year})`);
        query = query.gte('date', startDate).lte('date', endDate);
      } else if (selectedYear) {
        // Si seulement l'année est spécifiée
        const startDate = `${selectedYear}-01-01`;
        const endDate = `${selectedYear}-12-31`;
        console.log(`Filtrage par année: ${startDate} à ${endDate}`);
        query = query.gte('date', startDate).lte('date', endDate);
      } else {
        console.log('Aucun filtre de date appliqué');
      }

      const { data, error } = await query.order('invoice_number', { ascending: true });

      if (error) throw error;

      const invoicesWithPayments = data?.map(invoice => ({
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        client_id: invoice.client_id,
        client_name: (invoice.clients as any)?.company || (invoice.clients as any)?.name || 'Client inconnu',
        date: invoice.date,
        total_amount: invoice.total_amount,
        amount_paid: invoice.amount_paid || 0,
        status: invoice.status,
        remaining_balance: invoice.total_amount - (invoice.amount_paid || 0),
        payment_progress: ((invoice.amount_paid || 0) / invoice.total_amount) * 100,
        currency: (invoice.currencies as any) || { code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 }
      })) || [];

      // Afficher toutes les factures, pas seulement celles impayées
      setInvoices(invoicesWithPayments);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching invoices:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les factures",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async (invoiceId?: string) => {
    try {
      let query = supabase
        .from('payments')
        .select('*')
        .order('payment_date', { ascending: false });

      if (invoiceId) {
        query = query.eq('invoice_id', invoiceId);
      }

      const { data, error } = await query;

      if (error) throw error;

      setPayments(data || []);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching payments:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les paiements",
        variant: "destructive"
      });
    }
  };

  const createPayment = async (paymentData: {
    invoice_id: string;
    amount: number;
    payment_date: string;
    payment_method: string;
    reference?: string;
    notes?: string;
  }) => {
    try {
      // Récupérer l'organization_id depuis le profil utilisateur
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      if (!profile?.organization_id) {
        throw new Error('Organization ID not found');
      }

      // Récupérer la facture pour vérifier le stock avant paiement
      const { data: invoice } = await supabase
        .from('invoices')
        .select(`
          id, 
          invoice_number,
          total_amount, 
          amount_paid, 
          status,
          invoice_items(*)
        `)
        .eq('id', paymentData.invoice_id)
        .single();

      if (invoice) {
        const newAmountPaid = (invoice.amount_paid || 0) + paymentData.amount;
        const willBeFullyPaid = newAmountPaid >= invoice.total_amount;

        // Si la facture va être marquée comme payée, vérifier le stock
        if (willBeFullyPaid && invoice.status !== 'sent' && invoice.status !== 'paid') {
          try {
            // Récupérer les items de la facture pour vérifier le stock manuellement
            const { data: invoiceItems, error: itemsError } = await supabase
              .from('invoice_items')
              .select(`
                quantity,
                description,
                product_id,
                products!inner(
                  name,
                  track_stock,
                  stock_quantity
                )
              `)
              .eq('invoice_id', paymentData.invoice_id);

            if (itemsError) throw itemsError;

            // Vérifier le stock pour chaque produit
            const insufficientItems: string[] = [];
            
            for (const item of invoiceItems || []) {
              const product = item.products;
              if (product && product.track_stock) {
                const currentStock = product.stock_quantity || 0;
                const neededStock = item.quantity;
                const newStock = currentStock - neededStock;
                
                if (newStock < 0) {
                  insufficientItems.push(
                    `${Math.abs(newStock)} unité(s) de "${product.name}" (disponible: ${currentStock}, demandé: ${neededStock})`
                  );
                }
              }
            }
            
            if (insufficientItems.length > 0) {
              const errorMessage = `Stock insuffisant pour payer cette facture. Il manque :\n- ${insufficientItems.join('\n- ')}\nVeuillez alimenter votre stock avant de marquer cette facture comme payée.`;
              throw new Error(errorMessage);
            }
            
            // Si tout va bien, mettre à jour le stock
            for (const item of invoiceItems || []) {
              const product = item.products;
              if (product && product.track_stock) {
                const currentStock = product.stock_quantity || 0;
                const newStock = currentStock - item.quantity;
                
                // Mettre à jour le stock du produit
                await supabase
                  .from('products')
                  .update({ stock_quantity: newStock })
                  .eq('id', item.product_id);
                
                // Créer un mouvement de stock
                await supabase
                  .from('stock_movements')
                  .insert({
                    organization_id: profile.organization_id,
                    product_id: item.product_id,
                    movement_type: 'out',
                    quantity: item.quantity,
                    reference_type: 'invoice',
                    reference_id: paymentData.invoice_id,
                    reason: 'Vente facturée',
                    notes: `Facture ${invoice.invoice_number} - ${item.description}`,
                    created_by: (await supabase.auth.getUser()).data.user?.id
                  });
              }
            }
            
          } catch (stockError: any) {
            throw new Error(stockError.message || `Stock insuffisant. Veuillez alimenter votre stock avant de marquer cette facture comme payée. Vous pouvez aller dans la section Stock pour ajouter les quantités nécessaires.`);
          }
        }
      }

      const { error } = await supabase
        .from('payments')
        .insert([{
          ...paymentData,
          organization_id: profile.organization_id
        }]);

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Paiement enregistré avec succès"
      });

      // Refresh les données avec les filtres actuels
      const currentFilters = {
        month: undefined as string | undefined,
        year: new Date().getFullYear()
      };
      
      // On ne peut pas accéder aux filtres depuis ici, donc on refresh sans filtres
      // Le composant parent se chargera de refiltrer via useEffect
      await fetchInvoicesWithPayments();
      await fetchPayments();

      return true;
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error creating payment:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible d'enregistrer le paiement",
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    fetchInvoicesWithPayments();
    fetchPayments();
  }, []);

  return {
    invoices,
    payments,
    loading,
    fetchInvoicesWithPayments,
    fetchPayments,
    createPayment,
    refetch: () => {
      fetchInvoicesWithPayments();
      fetchPayments();
    }
  };
};