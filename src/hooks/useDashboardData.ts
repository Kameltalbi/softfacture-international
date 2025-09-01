
import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { convertToDefaultCurrency, convertMultipleToDefaultCurrency } from '@/utils/currencyConverter';

interface DashboardKpiData {
  totalRevenue: number;
  totalEncaisse: number;
  totalVat: number;
  totalInvoices: number;
  totalExportRevenue: number;
  activeClients: number;
  currency: { code: string; symbol: string; name: string; decimal_places: number };
}

interface DashboardChartData {
  caByCategory: Array<{
    category: string;
    amount: number;
  }>;
  caByProduct: Array<{
    name: string;
    revenue: number;
  }>;
  monthlyComparison: Array<{
    month: string;
    currentYear: number;
    previousYear: number;
  }>;
  invoicesPerMonth: Array<{
    month: string;
    count: number;
  }>;
  top20Clients: Array<{
    name: string;
    revenue: number;
  }>;
  salesChannelDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  invoiceStatusDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
}

export const useDashboardData = (selectedYear: number) => {
  const { profile } = useAuth();
  const { exchangeRates } = useExchangeRates();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(true);

  // Function to refresh all dashboard data
  const refreshData = () => {
    // process.env.NODE_ENV !== "production" && console.log('🔄 Refreshing dashboard data...'); // 🧹 Removed in production
    queryClient.invalidateQueries({ queryKey: ['dashboardData'] });
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
    fetchDashboardData();
  };
  const [kpiData, setKpiData] = useState<DashboardKpiData>({
    totalRevenue: 0,
    totalEncaisse: 0,
    totalVat: 0,
    totalInvoices: 0,
    totalExportRevenue: 0,
    activeClients: 0,
    currency: { code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 }
  });
  const [chartData, setChartData] = useState<DashboardChartData>({
    caByCategory: [],
    caByProduct: [],
    monthlyComparison: [],
    invoicesPerMonth: [],
    top20Clients: [],
    salesChannelDistribution: [],
    invoiceStatusDistribution: []
  });

  useEffect(() => {
    if (profile?.organization_id && exchangeRates.length >= 0) {
      process.env.NODE_ENV !== "production" && console.log('🔍 Dashboard - Fetching yearly data for organization:', profile.organization_id, 'Year:', selectedYear);
      fetchDashboardData();
    }
  }, [profile?.organization_id, selectedYear, exchangeRates]);

  const fetchOrganizationCurrency = async () => {
    if (!profile?.organization_id) return { id: '', code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 };

    try {
      const { data, error } = await supabase
        .from('currencies')
        .select('id, code, symbol, name, decimal_places')
        .eq('organization_id', profile.organization_id)
        .eq('is_primary', true)
        .single();

      if (error || !data) {
        return { id: '', code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 };
      }

      return {
        id: data.id,
        code: data.code,
        symbol: data.symbol,
        name: data.name,
        decimal_places: data.decimal_places
      };
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la récupération de la devise:', error);
      return { id: '', code: 'EUR', symbol: '€', name: 'Euro', decimal_places: 2 };
    }
  };

  const fetchDashboardData = async () => {
    if (!profile?.organization_id) {
      // process.env.NODE_ENV !== "production" && console.log('❌ Dashboard - No organization_id found in profile'); // 🧹 Removed in production
      return;
    }

    process.env.NODE_ENV !== "production" && console.log('📊 Dashboard - Starting yearly data fetch for org:', profile.organization_id, 'Year:', selectedYear);
    setLoading(true);
    
    try {
      const currency = await fetchOrganizationCurrency();
      process.env.NODE_ENV !== "production" && console.log('💰 Dashboard - Currency:', currency);

      const kpis = await fetchKpiData();
      process.env.NODE_ENV !== "production" && console.log('📈 Dashboard - KPIs for year:', selectedYear, kpis);
      
      setKpiData({
        ...kpis,
        currency
      });

      const charts = await fetchChartData();
      process.env.NODE_ENV !== "production" && console.log('📊 Dashboard - Charts for year:', selectedYear, charts);
      setChartData(charts);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('❌ Dashboard - Erreur lors de la récupération des données:', error);
    } finally {
      setLoading(false);
    }
  };

  // 🚀 OPTIMISATION: Requête unique pour toutes les données dashboard
  const fetchAllDashboardData = async () => {
    const orgId = profile?.organization_id;
    if (!orgId) {
      // process.env.NODE_ENV !== "production" && console.log('❌ Dashboard - No organization ID'); // 🧹 Removed in production
      return null;
    }

    // Récupérer la devise par défaut
    const currency = await fetchOrganizationCurrency();

    // Dates pour année courante et précédente
    const currentYearStart = `${selectedYear}-01-01`;
    const currentYearEnd = `${selectedYear}-12-31`;
    const prevYearStart = `${selectedYear - 1}-01-01`;
    const prevYearEnd = `${selectedYear - 1}-12-31`;

    process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.log('🚀 Dashboard - Fetching optimized data for years:', selectedYear - 1, 'to', selectedYear);

    // 🎯 UNE SEULE REQUÊTE pour toutes les données nécessaires (factures et avoirs)
    const { data: allInvoicesData, error: dataError } = await supabase
      .from('invoices')
      .select(`
        id,
        date,
        status,
        subtotal,
        total_amount,
        tax_amount,
        currency_id,
        sales_channel,
        client_id,
        clients(id, name, company),
        invoice_items(
          id,
          description,
          quantity,
          unit_price,
          total_price,
          product_id,
          products(id, name, category)
        ),
        currencies(id, code, symbol, name, decimal_places)
      `)
      .eq('organization_id', orgId)
      .gte('date', prevYearStart)
      .lte('date', currentYearEnd)
      .neq('est_annulee', true)
      .neq('status', 'cancelled')
      .order('date', { ascending: false });

    // 🚀 NOUVELLE REQUÊTE pour les avoirs valides - DEBUG AJOUTÉ
    console.log('🔍 CREDIT NOTES - Recherche pour org:', orgId, 'entre', prevYearStart, 'et', currentYearEnd);
    
    const { data: allCreditNotesData, error: creditNotesError } = await supabase
      .from('credit_notes')
      .select(`
        id,
        date,
        status,
        total_amount,
        type,
        client_id,
        clients(id, name, company),
        credit_note_items(
          id,
          description,
          total_price,
          product_id,
          products(id, name, category)
        )
      `)
      .eq('organization_id', orgId)
      .gte('date', prevYearStart)
      .lte('date', currentYearEnd)
      .order('date', { ascending: false });

    console.log('🔍 CREDIT NOTES - Tous les avoirs trouvés:', allCreditNotesData?.length || 0);
    allCreditNotesData?.forEach(cn => {
      console.log('📄 AVOIR:', {
        id: cn.id,
        date: cn.date,
        status: cn.status,
        amount: cn.total_amount,
        type: cn.type
      });
    });

    // Filtrer manuellement les avoirs valides (pas draft ni cancelled)
    const validCreditNotes = allCreditNotesData?.filter(cn => 
      cn.status && !['draft', 'cancelled'].includes(cn.status)
    ) || [];

    console.log('✅ CREDIT NOTES - Avoirs valides (non draft/cancelled):', validCreditNotes.length);
    validCreditNotes.forEach(cn => {
      console.log('✅ AVOIR VALIDE:', {
        id: cn.id,
        status: cn.status,
        amount: cn.total_amount
      });
    });

    if (dataError) {
      process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.error('❌ Dashboard - Error fetching invoices:', dataError);
      return null;
    }

    if (creditNotesError) {
      process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.error('❌ Dashboard - Error fetching credit notes:', creditNotesError);
    }

    process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.log('📊 Dashboard - Total invoices loaded:', allInvoicesData?.length || 0);
    process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.log('📄 Dashboard - Total credit notes loaded:', allCreditNotesData?.length || 0);

    // Séparer les données par année et filtrer les avoirs valides
    const currentYearInvoices = allInvoicesData?.filter(inv => {
      const invDate = new Date(inv.date);
      return invDate.getFullYear() === selectedYear;
    }) || [];

    const prevYearInvoices = allInvoicesData?.filter(inv => {
      const invDate = new Date(inv.date);
      return invDate.getFullYear() === selectedYear - 1;
    }) || [];

    // ✅ CORRECTION : Utiliser seulement les avoirs VALIDES (pas draft/cancelled) pour l'année courante
    const currentYearCreditNotes = validCreditNotes?.filter(cn => {
      const cnDate = new Date(cn.date);
      return cnDate.getFullYear() === selectedYear;
    }) || [];

    // ✅ CORRECTION : Utiliser seulement les avoirs VALIDES pour l'année précédente
    const prevYearCreditNotes = validCreditNotes?.filter(cn => {
      const cnDate = new Date(cn.date);
      return cnDate.getFullYear() === selectedYear - 1;
    }) || [];

    console.log('📊 ANNÉES - Avoirs valides année courante:', currentYearCreditNotes.length);
    console.log('📊 ANNÉES - Avoirs valides année précédente:', prevYearCreditNotes.length);

    return {
      currency,
      currentYearInvoices,
      prevYearInvoices,
      currentYearCreditNotes,
      prevYearCreditNotes,
      allInvoicesData,
      allCreditNotesData
    };
  };

  const fetchKpiData = async (): Promise<Omit<DashboardKpiData, 'currency'>> => {
    const dashboardData = await fetchAllDashboardData();
    if (!dashboardData) {
      return {
        totalRevenue: 0,
        totalEncaisse: 0,
        totalVat: 0,
        totalInvoices: 0,
        totalExportRevenue: 0,
        activeClients: 0
      };
    }

    const { currency, currentYearInvoices, currentYearCreditNotes } = dashboardData;

    // 🚀 CALCULS OPTIMISÉS avec données pré-chargées - INCLUANT LA DÉDUCTION DES AVOIRS
    
    // Calculer le montant total des avoirs valides pour l'année courante
    console.log('💰 KPI - Calcul des avoirs pour année courante:', selectedYear);
    console.log('💰 KPI - Avoirs validés disponibles:', currentYearCreditNotes?.length || 0);
    
    const totalCreditNotesAmount = currentYearCreditNotes?.reduce((sum, cn) => {
      console.log('💰 KPI - Traitement avoir:', {
        id: cn.id,
        amount: cn.total_amount,
        status: cn.status
      });
      
      const convertedAmount = convertToDefaultCurrency(
        Math.abs(cn.total_amount || 0), // ✅ CORRECTION: Utiliser valeur absolue pour éviter la confusion avec les négatifs
        currency.id, // Les avoirs utilisent probablement la devise par défaut
        currency.id,
        exchangeRates
      );
      
      console.log('💰 KPI - Montant avoir converti (abs):', convertedAmount);
      return sum + convertedAmount;
    }, 0) || 0;

    console.log('💰 KPI - TOTAL des avoirs valides (à soustraire):', totalCreditNotesAmount);

    // CA Export (factures avec sales_channel = 'export')
    const totalExportRevenue = currentYearInvoices?.filter(inv => inv.sales_channel === 'export').reduce((sum, inv) => {
      const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;

    // Calculs des KPI avec conversion de devises
    const totalInvoices = currentYearInvoices?.length || 0;
    
    // Convertir tous les montants vers la devise par défaut
    // Utiliser le montant net HT (total_amount - tax_amount) pour prendre en compte les remises
    const totalRevenueGross = currentYearInvoices?.reduce((sum, inv) => {
      const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;

    console.log('💰 KPI - CA brut (sans avoirs):', totalRevenueGross);

    // 📉 DÉDUCTION DES AVOIRS : CA net = CA brut - montant des avoirs valides
    const totalRevenue = totalRevenueGross - totalCreditNotesAmount;
    
    console.log('💰 KPI - CA NET (avec déduction avoirs):', totalRevenue);
    console.log('💰 KPI - RÉSUMÉ CALCUL:', {
      caBrut: totalRevenueGross,
      avoirsValides: totalCreditNotesAmount,
      caNet: totalRevenue,
      différence: totalRevenueGross - totalRevenue
    });
    
    const totalEncaisse = currentYearInvoices?.filter(inv => inv.status === 'paid').reduce((sum, inv) => {
      const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;
    
    const totalVat = currentYearInvoices?.reduce((sum, inv) => {
      const convertedAmount = convertToDefaultCurrency(
        inv.tax_amount || 0,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;
    
    // Clients actifs (ayant généré du CA)
    const activeClientsSet = new Set();
    currentYearInvoices?.forEach(invoice => {
      const netAmountHT = (invoice.total_amount || 0) - (invoice.tax_amount || 0);
      if (netAmountHT > 0) {
        activeClientsSet.add(invoice.client_id);
      }
    });
    const activeClients = activeClientsSet.size;

    process.env.NODE_ENV !== "production" && console.log('📊 KPI - Calculated values for FULL YEAR (avec déduction des avoirs):', {
      year: selectedYear,
      totalInvoices,
      totalRevenueGross,
      totalCreditNotesAmount,
      totalRevenue: totalRevenue,
      totalEncaisse,
      totalVat,
      totalExportRevenue,
      activeClients
    });

    return {
      totalRevenue,
      totalEncaisse,
      totalVat,
      totalInvoices,
      totalExportRevenue,
      activeClients
    };
  };

  const fetchChartData = async (): Promise<DashboardChartData> => {
    // 🚀 OPTIMISATION: Utiliser les données pré-chargées
    const dashboardData = await fetchAllDashboardData();
    if (!dashboardData) {
      return {
        caByCategory: [],
        caByProduct: [],
        monthlyComparison: [],
        invoicesPerMonth: [],
        top20Clients: [],
        salesChannelDistribution: [],
        invoiceStatusDistribution: []
      };
    }

    const { currency, currentYearInvoices, prevYearInvoices, currentYearCreditNotes, prevYearCreditNotes } = dashboardData;
    process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.log('📊 Charts - Using pre-loaded data for year:', selectedYear);

    // 1. CA par catégorie avec conversion - DÉDUCTION DES AVOIRS PAR CATÉGORIE
    const categoryMap = new Map<string, number>();
    
    // 🚀 OPTIMISATION: Pas besoin de requête séparée, utiliser les catégories des produits dans les items
    process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== "production" && console.log('📄 Factures avec items (optimisé):', currentYearInvoices?.length);
    
    // Ajouter le CA des factures par catégorie
    currentYearInvoices?.forEach(invoice => {
      invoice.invoice_items?.forEach(item => {
        let category = 'Non catégorisé';
        
        // 🚀 OPTIMISATION: Catégorisation simplifiée
        if (item.products?.category && item.products.category.trim() !== '') {
          category = item.products.category;
        }
        
        // Convertir le montant vers la devise par défaut
        const convertedAmount = convertToDefaultCurrency(
          item.total_price || 0,
          invoice.currency_id || currency.id,
          currency.id,
          exchangeRates
        );
        
        const current = categoryMap.get(category) || 0;
        categoryMap.set(category, current + convertedAmount);
      });
    });

    // 📉 DÉDUIRE les avoirs par catégorie
    currentYearCreditNotes?.forEach(creditNote => {
      creditNote.credit_note_items?.forEach(item => {
        let category = 'Non catégorisé';
        
        if (item.products?.category && item.products.category.trim() !== '') {
          category = item.products.category;
        }
        
        // Convertir le montant vers la devise par défaut et le déduire
        const convertedAmount = convertToDefaultCurrency(
          item.total_price || 0,
          currency.id, // Les avoirs utilisent probablement la devise par défaut
          currency.id,
          exchangeRates
        );
        
        const current = categoryMap.get(category) || 0;
        categoryMap.set(category, current - convertedAmount); // ✅ Soustraire sans Math.max pour permettre les valeurs négatives
      });
    });

    const caByCategory = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .filter(item => item.amount > 0); // Filtrer les catégories avec un CA négatif ou nul

    // 2. CA par produit avec conversion - DÉDUCTION DES AVOIRS PAR PRODUIT
    const productMap = new Map<string, number>();
    
    // Ajouter le CA des factures par produit
    currentYearInvoices?.forEach(invoice => {
      invoice.invoice_items?.forEach(item => {
        const productName = item.products?.name || item.description;
        
        // Convertir le montant vers la devise par défaut
        const convertedAmount = convertToDefaultCurrency(
          item.total_price || 0,
          invoice.currency_id || currency.id,
          currency.id,
          exchangeRates
        );
        
        const current = productMap.get(productName) || 0;
        productMap.set(productName, current + convertedAmount);
      });
    });

    // 📉 DÉDUIRE les avoirs par produit
    currentYearCreditNotes?.forEach(creditNote => {
      creditNote.credit_note_items?.forEach(item => {
        const productName = item.products?.name || item.description;
        
        // Convertir le montant vers la devise par défaut et le déduire
        const convertedAmount = convertToDefaultCurrency(
          item.total_price || 0,
          currency.id,
          currency.id,
          exchangeRates
        );
        
        const current = productMap.get(productName) || 0;
        productMap.set(productName, current - convertedAmount); // ✅ Soustraire sans Math.max pour permettre les valeurs négatives
      });
    });

    const caByProduct = Array.from(productMap.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .filter(item => item.revenue > 0) // Filtrer les produits avec un CA négatif ou nul
      .sort((a, b) => b.revenue - a.revenue);

    // 3. Comparaison mensuelle avec année précédente - AVEC DÉDUCTION DES AVOIRS
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    // 🚀 OPTIMISATION: Utiliser les données pré-chargées avec déduction des avoirs
    const monthlyComparison = months.map((month, monthIndex) => {
      // CA des factures pour le mois
      const currentYearAmount = currentYearInvoices
        ?.filter(inv => {
          const invDate = new Date(inv.date);
          return invDate.getMonth() === monthIndex;
        })
        .reduce((sum, inv) => {
          const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
          const convertedAmount = convertToDefaultCurrency(
            netAmountHT,
            inv.currency_id || currency.id,
            currency.id,
            exchangeRates
          );
          return sum + convertedAmount;
        }, 0) || 0;

      // Montant des avoirs pour le mois (à déduire)
      const currentMonthCreditNotes = currentYearCreditNotes
        ?.filter(cn => {
          const cnDate = new Date(cn.date);
          return cnDate.getMonth() === monthIndex;
        })
        .reduce((sum, cn) => {
          const convertedAmount = convertToDefaultCurrency(
            cn.total_amount || 0,
            currency.id,
            currency.id,
            exchangeRates
          );
          return sum + convertedAmount;
        }, 0) || 0;

      const previousYearAmount = prevYearInvoices
        ?.filter(inv => {
          const invDate = new Date(inv.date);
          return invDate.getMonth() === monthIndex;
        })
        .reduce((sum, inv) => {
          const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
          const convertedAmount = convertToDefaultCurrency(
            netAmountHT,
            inv.currency_id || currency.id,
            currency.id,
            exchangeRates
          );
          return sum + convertedAmount;
        }, 0) || 0;

      // Montant des avoirs de l'année précédente pour le mois (à déduire)
      const previousMonthCreditNotes = prevYearCreditNotes
        ?.filter(cn => {
          const cnDate = new Date(cn.date);
          return cnDate.getMonth() === monthIndex;
        })
        .reduce((sum, cn) => {
          const convertedAmount = convertToDefaultCurrency(
            cn.total_amount || 0,
            currency.id,
            currency.id,
            exchangeRates
          );
          return sum + convertedAmount;
        }, 0) || 0;

      return {
        month,
        currentYear: Math.max(0, currentYearAmount - currentMonthCreditNotes),
        previousYear: Math.max(0, previousYearAmount - previousMonthCreditNotes)
      };
    });

    // 4. Nombre de factures par mois
    const invoicesPerMonthMap = new Map<string, number>();
    currentYearInvoices?.forEach(invoice => {
      const month = new Date(invoice.date).getMonth();
      const monthName = months[month];
      const current = invoicesPerMonthMap.get(monthName) || 0;
      invoicesPerMonthMap.set(monthName, current + 1);
    });
    const invoicesPerMonth = months.map(month => ({
      month,
      count: invoicesPerMonthMap.get(month) || 0
    }));

    // 5. Top 20 clients par CA avec conversion
    const clientRevenueMap = new Map<string, number>();
    currentYearInvoices?.forEach(invoice => {
      const clientName = invoice.clients?.company || invoice.clients?.name || 'Client inconnu';
      
      // Convertir le montant vers la devise par défaut
      const netAmountHT = (invoice.total_amount || 0) - (invoice.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        invoice.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      
      const current = clientRevenueMap.get(clientName) || 0;
      clientRevenueMap.set(clientName, current + convertedAmount);
    });
    const top20Clients = Array.from(clientRevenueMap.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 20);

    // 6. Répartition CA local vs export
    const localRevenue = currentYearInvoices?.filter(inv => inv.sales_channel !== 'export').reduce((sum, inv) => {
      const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;
    
    const exportRevenue = currentYearInvoices?.filter(inv => inv.sales_channel === 'export').reduce((sum, inv) => {
      const netAmountHT = (inv.total_amount || 0) - (inv.tax_amount || 0);
      const convertedAmount = convertToDefaultCurrency(
        netAmountHT,
        inv.currency_id || currency.id,
        currency.id,
        exchangeRates
      );
      return sum + convertedAmount;
    }, 0) || 0;

    const salesChannelDistribution = [
      {
        name: 'Local',
        value: localRevenue,
        color: '#22c55e'
      },
      {
        name: 'Export',
        value: exportRevenue,
        color: '#3b82f6'
      }
    ].filter(item => item.value > 0);

    // 7. Répartition factures payées vs non payées
    const paidInvoices = currentYearInvoices?.filter(inv => inv.status === 'paid').length || 0;
    const unpaidInvoices = currentYearInvoices?.filter(inv => inv.status !== 'paid').length || 0;
    const invoiceStatusDistribution = [
      {
        name: 'Payées',
        value: paidInvoices,
        color: '#22c55e'
      },
      {
        name: 'Non payées',
        value: unpaidInvoices,
        color: '#ef4444'
      }
    ].filter(item => item.value > 0);

    process.env.NODE_ENV !== "production" && console.log('📊 Charts - Final data for full year:', {
      caByCategory: caByCategory.length,
      caByProduct: caByProduct.length,
      monthlyComparison: monthlyComparison.length,
      invoicesPerMonth: invoicesPerMonth.length,
      top20Clients: top20Clients.length,
      salesChannelDistribution: salesChannelDistribution.length,
      invoiceStatusDistribution: invoiceStatusDistribution.length
    });

    return {
      caByCategory,
      caByProduct,
      monthlyComparison,
      invoicesPerMonth,
      top20Clients,
      salesChannelDistribution,
      invoiceStatusDistribution
    };
  };

  return {
    kpiData,
    chartData,
    loading,
    refetch: fetchDashboardData,
    refreshData
  };
};
