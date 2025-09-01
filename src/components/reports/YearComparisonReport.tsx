
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useYearComparisonReport } from '@/hooks/useYearComparisonReport';
import { TrendingUp, TrendingDown, BarChart3, Activity } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface YearComparisonReportProps {
  selectedYear?: number;
}

export function YearComparisonReport({ selectedYear = new Date().getFullYear() }: YearComparisonReportProps) {
  const { currency } = useCurrency();
  const { data: comparisonData, isLoading, error } = useYearComparisonReport(selectedYear);
  
  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('fr-FR', { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const formatCurrencyShort = (amount: number) => {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M ${currency.symbol}`;
    } else if (amount >= 1000) {
      return `${(amount / 1000).toFixed(0)}k ${currency.symbol}`;
    }
    return `${amount.toFixed(0)} ${currency.symbol}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="h-80">
          <Skeleton className="w-full h-full" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive">Erreur lors du chargement des données de comparaison</p>
      </div>
    );
  }

  if (!comparisonData || comparisonData.length === 0) {
    return (
      <div className="text-center py-8">
        <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
        <p className="text-muted-foreground">Aucune donnée disponible pour la comparaison</p>
      </div>
    );
  }

  const totalCurrentYear = comparisonData.reduce((sum, data) => sum + data.currentYear, 0);
  const totalPreviousYear = comparisonData.reduce((sum, data) => sum + data.previousYear, 0);
  const overallGrowth = totalPreviousYear > 0 ? ((totalCurrentYear - totalPreviousYear) / totalPreviousYear) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header avec indicateur de croissance amélioré */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 p-6 rounded-lg border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-full ${overallGrowth >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              {overallGrowth >= 0 ? (
                <TrendingUp className="h-6 w-6 text-green-600" />
              ) : (
                <TrendingDown className="h-6 w-6 text-red-600" />
              )}
            </div>
            <div>
              <div className={`text-2xl font-bold ${overallGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {overallGrowth >= 0 ? '+' : ''}{overallGrowth.toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground">
                Croissance vs {selectedYear - 1}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold">{formatCurrencyShort(totalCurrentYear)}</div>
            <div className="text-sm text-muted-foreground">CA {selectedYear}</div>
          </div>
        </div>
      </div>

      {/* Graphique combiné amélioré */}
      <div className="h-96 bg-gradient-to-t from-gray-50 to-white p-4 rounded-lg border">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <defs>
              <linearGradient id="currentYearGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.1}/>
              </linearGradient>
              <linearGradient id="previousYearGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" opacity={0.6} />
            <XAxis 
              dataKey="month" 
              stroke="#6B7280" 
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              stroke="#6B7280" 
              fontSize={12}
              tickFormatter={formatCurrencyShort}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              yAxisId="growth"
              orientation="right"
              stroke="#F59E0B" 
              fontSize={12}
              tickFormatter={(value) => `${value.toFixed(0)}%`}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip 
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name === 'currentYear' ? selectedYear.toString() : (selectedYear - 1).toString()
              ]}
              labelStyle={{ color: '#374151' }}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                backdropFilter: 'blur(10px)'
              }}
            />
            <Legend 
              wrapperStyle={{ paddingTop: '20px' }}
              iconType="circle"
            />
            
            {/* Barres pour les données */}
            <Bar 
              dataKey="currentYear" 
              fill="url(#currentYearGradient)"
              name={selectedYear.toString()}
              radius={[4, 4, 0, 0]}
              opacity={0.8}
            />
            <Bar 
              dataKey="previousYear" 
              fill="url(#previousYearGradient)"
              name={(selectedYear - 1).toString()}
              radius={[4, 4, 0, 0]}
              opacity={0.8}
            />
            
            {/* Ligne de croissance */}
            <Line 
              type="monotone" 
              dataKey="growth" 
              stroke="#F59E0B"
              strokeWidth={3}
              name="Croissance (%)"
              dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
              yAxisId="growth"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Statistiques détaillées */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-700">Total {selectedYear}</span>
          </div>
          <div className="text-xl font-bold text-green-800">{formatCurrency(totalCurrentYear)}</div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-sky-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-700">Total {selectedYear - 1}</span>
          </div>
          <div className="text-xl font-bold text-blue-800">{formatCurrency(totalPreviousYear)}</div>
        </div>
        
        <div className={`bg-gradient-to-br p-4 rounded-lg border ${
          overallGrowth >= 0 
            ? 'from-green-50 to-emerald-50 border-green-200' 
            : 'from-red-50 to-rose-50 border-red-200'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            {overallGrowth >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
            <span className={`text-sm font-medium ${
              overallGrowth >= 0 ? 'text-green-700' : 'text-red-700'
            }`}>
              Évolution
            </span>
          </div>
          <div className={`text-xl font-bold ${
            overallGrowth >= 0 ? 'text-green-800' : 'text-red-800'
          }`}>
            {overallGrowth >= 0 ? '+' : ''}{overallGrowth.toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  );
}
