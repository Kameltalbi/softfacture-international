import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useQuoteNumber() {
  const { organization } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const generateQuoteNumber = async () => {
    if (!organization?.id) return '';

    setIsLoading(true);
    try {
      process.env.NODE_ENV !== "production" && console.log('🔍 Génération numéro de devis pour organisation:', organization.id);
      
      // Récupérer les paramètres de numérotation pour les devis
      const { data: numberingConfig, error: numberingError } = await supabase
        .from('document_numberings')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('document_type', 'quote')
        .single();

      process.env.NODE_ENV !== "production" && console.log('📋 Paramètres de numérotation devis récupérés:', numberingConfig);

      if (numberingError) {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération des paramètres de numérotation:', numberingError);
        const currentYear = new Date().getFullYear();
        return `DEVIS-${currentYear}-0001`;
      }

      // Trouver le prochain numéro disponible en vérifiant les numéros existants
      let nextNumber = numberingConfig.next_number;
      let quoteNumber = '';
      let isUnique = false;
      let attempts = 0;
      const maxAttempts = 100; // Sécurité pour éviter les boucles infinies

      while (!isUnique && attempts < maxAttempts) {
        // Générer le numéro selon le format
        if (numberingConfig.format === 'incremental') {
          quoteNumber = `${numberingConfig.prefix}${String(nextNumber).padStart(4, '0')}`;
        } else {
          const currentYear = new Date().getFullYear();
          quoteNumber = `${numberingConfig.prefix}${currentYear}-${String(nextNumber).padStart(4, '0')}`;
        }

        // Vérifier si ce numéro existe déjà
        const { data: existingQuote } = await supabase
          .from('quotes')
          .select('id')
          .eq('organization_id', organization.id)
          .eq('quote_number', quoteNumber)
          .maybeSingle();

        if (!existingQuote) {
          isUnique = true;
          // Mettre à jour le next_number dans la configuration
          await supabase
            .from('document_numberings')
            .update({ next_number: nextNumber + 1 })
            .eq('organization_id', organization.id)
            .eq('document_type', 'quote');
        } else {
          nextNumber++;
          attempts++;
        }
      }

      if (attempts >= maxAttempts) {
        throw new Error('Impossible de générer un numéro de devis unique');
      }

      process.env.NODE_ENV !== "production" && console.log('🎯 Numéro de devis généré:', quoteNumber);

      return quoteNumber;
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('💥 Erreur lors de la génération du numéro de devis:', error);
      const currentYear = new Date().getFullYear();
      const timestamp = Date.now().toString().slice(-4);
      return `DEVIS-${currentYear}-${timestamp}`;
    } finally {
      setIsLoading(false);
    }
  };

  return { generateQuoteNumber, isLoading };
}