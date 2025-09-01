import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useCreditNoteNumber() {
  const { organization } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const generateCreditNoteNumber = async () => {
    if (!organization?.id) return '';

    setIsLoading(true);
    try {
      process.env.NODE_ENV !== "production" && console.log('🔍 Génération numéro d\'avoir pour organisation:', organization.id);
      
      // Récupérer les paramètres de numérotation pour les avoirs
      const { data: numberingConfig, error: numberingError } = await supabase
        .from('document_numberings')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('document_type', 'credit_note')
        .single();

      process.env.NODE_ENV !== "production" && console.log('📋 Paramètres de numérotation avoir récupérés:', JSON.stringify(numberingConfig, null, 2));

      if (numberingError) {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération des paramètres de numérotation:', numberingError);
        const currentYear = new Date().getFullYear();
        return `AVOIR-${currentYear}-0001`;
      }

      let nextNumber = numberingConfig.next_number || 1;
      const currentYear = new Date().getFullYear();
      const prefix = numberingConfig.prefix || 'AV-';

      // Incrémenter le numéro suivant dans document_numberings
      await supabase
        .from('document_numberings')
        .update({ next_number: nextNumber + 1 })
        .eq('id', numberingConfig.id);

      const formattedNumber = `${prefix}${currentYear}-${nextNumber.toString().padStart(4, '0')}`;
      return formattedNumber;
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('💥 Erreur lors de la génération du numéro d\'avoir:', JSON.stringify({
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
        stack: error?.stack,
        full: error
      }, null, 2));
      const currentYear = new Date().getFullYear();
      return `AVOIR-${currentYear}-0001`;
    } finally {
      setIsLoading(false);
    }
  };

  return { generateCreditNoteNumber, isLoading };
}