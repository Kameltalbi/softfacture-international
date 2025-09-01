import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, TrendingUp, Eye, MousePointer, Shield, Calendar, CreditCard } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealAnalytics } from '@/hooks/useRealAnalytics';

interface AnalyticsData {
  totalVisits: number;
  uniqueVisitors: number;
  trialSignups: number;
  paidSignups: number;
  conversionRate: number;
  topPages: Array<{ page: string; visits: number }>;
}

const AnalyticsDashboard = () => {
  const { profile } = useAuth();
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const { stats, dailyVisits, topPages, loading, error, refreshData } = useRealAnalytics(period);

  // Check if user is superadmin
  if (!profile || profile.role !== 'superadmin') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Accès Restreint</h3>
          <p className="text-gray-500">Seuls les superadmins peuvent accéder aux analytics.</p>
        </div>
      </div>
    );
  }



  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A9C89]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-red-500 mb-4">⚠️ Erreur de chargement</div>
          <p className="text-gray-500 mb-4">{error}</p>
          <Button onClick={refreshData} variant="outline">
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Analytics Stats */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
        <div className="flex items-center gap-4">
          <Select value={period} onValueChange={(value: '7d' | '30d' | '90d') => setPeriod(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 jours</SelectItem>
              <SelectItem value="30d">30 jours</SelectItem>
              <SelectItem value="90d">90 jours</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={refreshData} variant="outline" size="sm">
            Actualiser
          </Button>
        </div>
      </div>

      {/* Debug Info */}
      <Card className="bg-gray-50 border-gray-200">
        <CardHeader>
          <CardTitle className="text-gray-700">🔍 Debug Info</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Période sélectionnée :</strong> {period}
            </div>
            <div>
              <strong>Données chargées :</strong> {stats ? 'Oui' : 'Non'}
            </div>
            <div>
              <strong>Visites totales :</strong> {stats?.total_visits || 0}
            </div>
            <div>
              <strong>Visiteurs uniques :</strong> {stats?.unique_visitors || 0}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visites Totales</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(stats?.total_visits || 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Données réelles - {period === '7d' ? '7 jours' : period === '30d' ? '30 jours' : '90 jours'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visiteurs Uniques</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(stats?.unique_visitors || 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Visiteurs uniques
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Essais Gratuits</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.trial_signups || 0}</div>
            <p className="text-xs text-muted-foreground">
              {(stats?.conversion_rate || 0).toFixed(1)}% taux de conversion
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inscriptions payantes</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.paid_signups || 0}</div>
            <p className="text-xs text-muted-foreground">
              {(stats?.trial_to_paid_rate || 0).toFixed(1)}% conversion essai→payant
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel */}
      <Card>
        <CardHeader>
          <CardTitle>Entonnoir de Conversion</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Visites</span>
              <span className="text-sm font-medium">{stats?.total_visits || 0}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Essais Gratuits</span>
              <span className="text-sm font-medium">{stats?.trial_signups || 0}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full" 
                style={{ width: `${(stats?.total_visits || 0) > 0 ? ((stats?.trial_signups || 0) / (stats?.total_visits || 1)) * 100 : 0}%` }}
              ></div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Paiements</span>
              <span className="text-sm font-medium">{stats?.paid_signups || 0}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-purple-600 h-2 rounded-full" 
                style={{ width: `${(stats?.trial_signups || 0) > 0 ? ((stats?.paid_signups || 0) / (stats?.trial_signups || 1)) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsDashboard; 