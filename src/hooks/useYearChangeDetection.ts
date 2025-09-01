import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

interface YearChangeDetectionProps {
  onResetConfirmed?: () => void;
}

export function useYearChangeDetection({ onResetConfirmed }: YearChangeDetectionProps = {}) {
  const [showResetPopup, setShowResetPopup] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [lastUsedYear, setLastUsedYear] = useState<number | null>(null);
  const { profile } = useAuth();
  const { toast } = useToast();

  const currentYear = new Date().getFullYear();

  useEffect(() => {
    const checkYearChange = async () => {
      if (!profile?.organization_id) return;

      // D'abord vérifier si on a déjà montré le popup pour cette année
      const popupShownKey = `yearResetPopup_${currentYear}_${profile.organization_id}`;
      const popupAlreadyShown = localStorage.getItem(popupShownKey) === 'true';
      
      if (popupAlreadyShown) {
        return; // Ne pas montrer le popup si déjà affiché cette année
      }

      try {
        // Vérifier la dernière date d'utilisation stockée dans localStorage
        const lastUsedYearKey = `lastUsedYear_${profile.organization_id}`;
        const storedLastYear = localStorage.getItem(lastUsedYearKey);
        const lastYear = storedLastYear ? parseInt(storedLastYear) : null;
        
        // Si c'est la première fois ou si on a vraiment changé d'année
        if (lastYear && lastYear < currentYear) {
          // Vérifier s'il y a des documents créés (compteurs > 1)
          const { data: numberings, error } = await supabase
            .from('document_numberings')
            .select('next_number')
            .eq('organization_id', profile.organization_id)
            .order('updated_at', { ascending: false })
            .limit(1);

          if (error) {
            process.env.NODE_ENV !== "production" && console.error('Error fetching document numberings:', error);
            return;
          }

          // Montrer le popup seulement s'il y a des documents existants ET qu'on a changé d'année
          const hasExistingDocuments = numberings && numberings.length > 0 && numberings.some(n => n.next_number > 1);
          
          if (hasExistingDocuments) {
            setLastUsedYear(lastYear);
            setShowResetPopup(true);
          }
        }
        
        // Mettre à jour l'année courante dans localStorage
        localStorage.setItem(lastUsedYearKey, currentYear.toString());
        
      } catch (error) {
        process.env.NODE_ENV !== "production" && console.error('Error checking year change:', error);
      }
    };

    checkYearChange();
  }, [profile?.organization_id, currentYear]);

  const handleResetConfirm = async () => {
    if (!profile?.organization_id) return;

    setIsResetting(true);
    try {
      // Reset all document numbering sequences for the new year
      const { error: resetError } = await supabase
        .from('document_numberings')
        .update({ 
          next_number: 1,
          updated_at: new Date().toISOString()
        })
        .eq('organization_id', profile.organization_id);

      if (resetError) throw resetError;

      // Plus besoin de nettoyer numbering_sequences car on utilise maintenant document_numberings uniquement
      // La réinitialisation des next_number dans document_numberings suffit

      // Mark that we've shown the popup for this year
      const popupShownKey = `yearResetPopup_${currentYear}_${profile.organization_id}`;
      localStorage.setItem(popupShownKey, 'true');

      toast({
        title: "Numérotation réinitialisée",
        description: `La numérotation des documents a été réinitialisée pour ${currentYear}.`,
      });

      setShowResetPopup(false);
      onResetConfirmed?.();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error resetting numbering:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la réinitialisation de la numérotation.",
        variant: "destructive"
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetCancel = () => {
    // Mark that we've shown the popup for this year (even if user cancels)
    if (profile?.organization_id) {
      const popupShownKey = `yearResetPopup_${currentYear}_${profile.organization_id}`;
      localStorage.setItem(popupShownKey, 'true');
    }
    setShowResetPopup(false);
  };

  return {
    showResetPopup,
    isResetting,
    lastUsedYear,
    currentYear,
    handleResetConfirm,
    handleResetCancel
  };
} 