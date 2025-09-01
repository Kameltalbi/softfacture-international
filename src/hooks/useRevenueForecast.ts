import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

interface ForecastData {
  month: string;
  pred: number;
  lower: number;
  upper: number;
}

export const useRevenueForecast = () => {
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reliability, setReliability] = useState(50);
  const { organization } = useAuth();

  const loadForecasts = async () => {
    if (!organization?.id) return;

    try {
      setIsLoading(true);
      // Using any to bypass TypeScript issues with forecasts_monthly not being in types
      const { data, error } = await supabase
        .from('forecasts_monthly' as any)
        .select('*')
        .eq('organization_id', organization.id)
        .gte('month', new Date().toISOString().slice(0, 7) + '-01')
        .order('month', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        const formattedData: ForecastData[] = data.map((item: any) => ({
          month: item.month,
          pred: item.revenue_pred,
          lower: item.revenue_lower,
          upper: item.revenue_upper,
        }));
        
        setForecastData(formattedData);
        setReliability((data[0] as any)?.reliability_score || 50);
      }
    } catch (err) {
      console.error('Error loading forecasts:', err);
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setIsLoading(false);
    }
  };

  // Generate new forecasts
  const generateForecast = async (horizon: number = 6) => {
    if (!organization?.id) return;

    try {
      setIsGenerating(true);
      setError(null);

      console.log('🚀 Starting forecast generation...', {
        organizationId: organization.id,
        horizon: horizon
      });

      const { data, error } = await supabase.functions.invoke('generate-revenue-forecast', {
        body: { 
          organization_id: organization.id,
          horizon: horizon 
        }
      });

      console.log('📡 Edge Function response:', { data, error });

      if (error) {
        console.error('❌ Edge Function error:', error);
        throw error;
      }

      if (data?.success) {
        console.log('✅ Forecast generation successful');
        // Reload forecasts after generation
        await loadForecasts();
        toast({
          title: "Prévisions générées",
          description: `Nouvelles prévisions pour ${horizon} mois créées avec succès.`,
        });
      } else {
        console.error('❌ Edge Function returned error:', data);
        throw new Error(data?.error || 'Erreur lors de la génération');
      }
    } catch (err) {
      console.error('💥 Error generating forecast:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erreur de génération';
      setError(errorMessage);
      toast({
        title: "Erreur",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    loadForecasts();
  }, [organization?.id]);

  return {
    forecastData,
    isLoading,
    isGenerating,
    error,
    reliability,
    generateForecast,
    loadForecasts,
  };
};