import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AnalyticsStats {
  total_visits: number;
  unique_visitors: number;
  trial_signups: number;
  paid_signups: number;
  conversion_rate: number;
  trial_to_paid_rate: number;
}

interface DailyVisit {
  visit_date: string;
  visits: number;
  unique_visitors: number;
}

interface TopPage {
  page_url: string;
  visits: number;
  unique_visitors: number;
}

export const useRealAnalytics = (period: '7d' | '30d' | '90d' = '30d') => {
  const [stats, setStats] = useState<AnalyticsStats>({
    total_visits: 0,
    unique_visitors: 0,
    trial_signups: 0,
    paid_signups: 0,
    conversion_rate: 0,
    trial_to_paid_rate: 0,
  });
  const [dailyVisits, setDailyVisits] = useState<DailyVisit[]>([]);
  const [topPages, setTopPages] = useState<TopPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Calculer les dates selon la période
  const getDateRange = () => {
    const endDate = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
    }
    
    return {
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
    };
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { start_date, end_date } = getDateRange();
      console.log('🔍 Fetching analytics for period:', { start_date, end_date, period });

      // 📊 Récupérer les statistiques analytics
      const { data: statsData, error: statsError } = await supabase.rpc('get_analytics_stats' as any, {
        start_date,
        end_date
      });

      if (statsError) {
        console.error('❌ Erreur lors de la récupération des stats:', statsError);
        throw new Error(`Erreur stats: ${statsError.message}`);
      }

      console.log('📊 Stats récupérées:', statsData);

      // 📈 Récupérer les visites quotidiennes
      const { data: dailyData, error: dailyError } = await supabase.rpc('get_daily_visits' as any, {
        start_date,
        end_date
      });

      if (dailyError) {
        console.warn('⚠️ Erreur get_daily_visits:', dailyError);
      } else {
        console.log('📈 Daily visits:', dailyData);
      }

      // 📄 Récupérer les pages les plus visitées
      const { data: pagesData, error: pagesError } = await supabase.rpc('get_top_pages' as any, {
        start_date,
        end_date,
        limit_count: 10
      });

      if (pagesError) {
        console.warn('⚠️ Erreur get_top_pages:', pagesError);
      } else {
        console.log('📄 Top pages:', pagesData);
      }

      // ✅ Mettre à jour les données
      if (statsData && Array.isArray(statsData) && statsData.length > 0) {
        // Les fonctions Supabase retournent un tableau, on prend le premier élément
        const firstStats = statsData[0];
        console.log('📊 Première statistique extraite:', firstStats);
        setStats(firstStats as AnalyticsStats);
        console.log('✅ Stats mises à jour:', firstStats);
      } else if (statsData && !Array.isArray(statsData)) {
        // Si c'est un objet direct
        console.log('📊 Stats reçues comme objet:', statsData);
        setStats(statsData as AnalyticsStats);
        console.log('✅ Stats mises à jour:', statsData);
      } else {
        console.log('⚠️ Pas de données stats valides, utilisation des valeurs par défaut');
        console.log('📊 Type de statsData:', typeof statsData, 'Valeur:', statsData);
        setStats({
          total_visits: 0,
          unique_visitors: 0,
          trial_signups: 0,
          paid_signups: 0,
          conversion_rate: 0,
          trial_to_paid_rate: 0,
        });
      }
      
      setDailyVisits(Array.isArray(dailyData) ? dailyData : []);
      setTopPages(Array.isArray(pagesData) ? pagesData : []);

    } catch (err) {
      console.error('❌ Error fetching analytics data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [period]);

  const refreshData = () => {
    fetchAnalyticsData();
  };

  return {
    stats,
    dailyVisits,
    topPages,
    loading,
    error,
    refreshData,
    period,
  };
}; 