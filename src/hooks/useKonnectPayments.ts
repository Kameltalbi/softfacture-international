import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface KonnectPaymentData {
  invoiceId: string;
  amount: number;
  clientEmail: string;
  clientPhone: string;
  clientName: string;
}

interface KonnectPayment {
  id: string;
  payment_ref: string;
  amount: number;
  status: string;
  pay_url: string;
  client_email: string;
  client_phone: string;
  client_name: string;
  created_at: string;
  updated_at: string;
}

export function useKonnectPayments() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const initiatePayment = async (paymentData: KonnectPaymentData) => {
    setLoading(true);
    try {
      process.env.NODE_ENV !== "production" && console.log('Initiation du paiement Konnect:', paymentData);

      const { data, error } = await supabase.functions.invoke('konnect-initiate-payment', {
        body: paymentData
      });

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Erreur fonction edge:', error);
        throw new Error(error.message || 'Erreur lors de l\'initiation du paiement');
      }

      if (!data.success) {
        throw new Error(data.error || 'Erreur lors de l\'initiation du paiement');
      }

      // Debug logs pour voir les données retournées
      console.log('🔍 Données reçues de l\'Edge Function:', data);
      console.log('🔍 URL de paiement:', data.payUrl);

      if (!data.payUrl) {
        throw new Error('URL de paiement manquante dans la réponse');
      }

      console.log('🚀 Redirection immédiate vers:', data.payUrl);
      
      toast({
        title: "Redirection en cours...",
        description: "Vous allez être redirigé vers la page de paiement",
      });

      // Rediriger immédiatement vers la page de paiement Konnect
      window.location.href = data.payUrl;

      return data;
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Erreur initiation paiement:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible d'initier le paiement",
        variant: "destructive",
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const checkPaymentStatus = async (paymentRef: string) => {
    setLoading(true);
    try {
      process.env.NODE_ENV !== "production" && console.log('Vérification du statut du paiement:', paymentRef);

      const { data, error } = await supabase.functions.invoke('konnect-check-payment', {
        body: { paymentRef }
      });

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Erreur fonction edge:', error);
        throw new Error(error.message || 'Erreur lors de la vérification');
      }

      if (!data.success) {
        throw new Error(data.error || 'Erreur lors de la vérification');
      }

      toast({
        title: "Statut vérifié",
        description: `Statut du paiement: ${data.status}`,
      });

      return data;
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Erreur vérification paiement:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de vérifier le paiement",
        variant: "destructive",
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getKonnectPayments = async (invoiceId?: string): Promise<KonnectPayment[]> => {
    try {
      let query = supabase
        .from('konnect_payments')
        .select('*')
        .order('created_at', { ascending: false });

      if (invoiceId) {
        query = query.eq('invoice_id', invoiceId);
      }

      const { data, error } = await query;

      if (error) {
        process.env.NODE_ENV !== "production" && console.error('Erreur récupération paiements Konnect:', error);
        throw error;
      }

      return data || [];
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Erreur récupération paiements:', error);
      toast({
        title: "Erreur",
        description: "Impossible de récupérer les paiements",
        variant: "destructive",
      });
      return [];
    }
  };

  return {
    loading,
    initiatePayment,
    checkPaymentStatus,
    getKonnectPayments
  };
}