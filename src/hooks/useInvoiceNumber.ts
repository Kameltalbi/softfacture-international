import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useInvoiceNumber() {
  const { organization } = useAuth();
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  

  const generateNextInvoiceNumber = async () => {
    // ✅ Les factures sont créées avec un numéro automatique
    // Le numéro est généré automatiquement par le trigger DB
    return '';
  };

  // ✅ Fonction pour prévisualiser le prochain numéro qui sera attribué
  const previewNextInvoiceNumber = async () => {
    if (!organization?.id) return 'Sera généré automatiquement';

    try {
      setIsLoading(true);
      
      process.env.NODE_ENV !== "production" && console.log('🔍 Prévisualisation numéro facture pour organisation:', organization.id);
      
      // Use the new year-based numbering system
      const currentYear = new Date().getFullYear();
      
      // Récupérer les paramètres de numérotation existants
      const { data: numberingConfig, error: numberingError } = await supabase
        .from('document_numberings')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('document_type', 'invoice')
        .single();

      process.env.NODE_ENV !== "production" && console.log('📋 Configuration numérotation facture:', JSON.stringify(numberingConfig, null, 2));
      process.env.NODE_ENV !== "production" && console.log('❌ Erreur numérotation:', numberingError);

      if (numberingError && numberingError.code !== 'PGRST116') {
        process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération de la configuration:', numberingError);
        return 'Sera généré automatiquement';
      }

      if (!numberingConfig) {
        process.env.NODE_ENV !== "production" && console.warn('⚠️ Aucune configuration de numérotation trouvée');
        return 'Sera généré automatiquement';
      }

      const prefix = numberingConfig.prefix || 'F';
      const nextNumber = numberingConfig.next_number || 1;
      
      // Générer le numéro selon la configuration existante
      // Si le prefix contient déjà l'année, ne pas la dupliquer
      let previewNumber;
      if (numberingConfig.format === 'yearly') {
        if (prefix.includes(currentYear.toString())) {
          previewNumber = `${prefix}${nextNumber.toString().padStart(4, '0')}`;
        } else {
          previewNumber = `${prefix}${currentYear}-${nextNumber.toString().padStart(4, '0')}`;
        }
      } else {
        previewNumber = `${prefix}${nextNumber.toString().padStart(4, '0')}`;
      }
      
      process.env.NODE_ENV !== "production" && console.log('🎯 Aperçu du prochain numéro:', previewNumber);
      return previewNumber;
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('💥 Erreur lors de la prévisualisation:', error);
      return 'Sera généré automatiquement';
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    const fetchPreviewNumber = async () => {
      if (organization?.id) {
        const previewNumber = await previewNextInvoiceNumber();
        setNextInvoiceNumber(previewNumber);
      } else {
        setNextInvoiceNumber('Sera généré automatiquement');
      }
    };

    fetchPreviewNumber();
  }, [organization?.id]);

  return { nextInvoiceNumber, generateNextInvoiceNumber, previewNextInvoiceNumber, isLoading };
}