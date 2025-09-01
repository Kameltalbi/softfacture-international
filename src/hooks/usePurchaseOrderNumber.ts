import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function usePurchaseOrderNumber() {
  const { organization } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const generatePurchaseOrderNumber = async () => {
    if (!organization?.id) return '';

    setIsLoading(true);
    try {
      process.env.NODE_ENV !== "production" && console.log('🔍 Génération numéro de bon de commande pour organisation:', organization.id);
      
      // Récupérer les paramètres de numérotation pour les bons de commande
      const { data: numberingConfig, error: numberingError } = await supabase
        .from('document_numberings')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('document_type', 'purchase_order')
        .single();

      process.env.NODE_ENV !== "production" && console.log('📋 Paramètres de numérotation BC récupérés:', numberingConfig);

      if (numberingError) {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération des paramètres de numérotation:', numberingError);
        const currentYear = new Date().getFullYear();
        return `CMD-${currentYear}-0001`;
      }

      // Générer le numéro directement avec document_numberings
      let nextNumber = numberingConfig.next_number || 1;
      const currentYear = new Date().getFullYear();
      const prefix = numberingConfig.prefix || 'CMD-';

      // Incrémenter le numéro suivant dans document_numberings
      await supabase
        .from('document_numberings')
        .update({ next_number: nextNumber + 1 })
        .eq('id', numberingConfig.id);

      const formattedNumber = `${prefix}${currentYear}-${nextNumber.toString().padStart(4, '0')}`;
      return formattedNumber;
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('💥 Erreur lors de la génération du numéro de BC:', error);
      const currentYear = new Date().getFullYear();
      return `CMD-${currentYear}-0001`;
    } finally {
      setIsLoading(false);
    }
  };

  return { generatePurchaseOrderNumber, isLoading };
}