import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, Download, Calendar, AlertCircle, ArrowLeft } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { useRevenueForecast } from "@/hooks/useRevenueForecast";
import { useCurrency } from "@/contexts/CurrencyContext";
import { formatCurrency } from "@/utils/currencyFormatter";
import { useNavigate } from "react-router-dom";

export const RevenueForecastReport = () => {
  const { currency } = useCurrency();
  const navigate = useNavigate();
  const { 
    forecastData, 
    isLoading, 
    error, 
    generateForecast, 
    isGenerating,
    reliability 
  } = useRevenueForecast();

  const handleGenerateForecast = () => {
    generateForecast(6); // 6 mois de prévisions
  };

  const handleExport = () => {
    // TODO: Implement export functionality
    console.log('Export forecast data');
  };

  if (error) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>Erreur lors du chargement des prévisions: {error}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header avec bouton retour */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/reports')}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux rapports
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Prévisions de Chiffre d'Affaires</h1>
          <p className="text-muted-foreground">
            Prévisions intelligentes basées sur l'analyse de vos factures
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleGenerateForecast}
            disabled={isGenerating}
            className="gap-2"
          >
            <TrendingUp className="h-4 w-4" />
            {isGenerating ? 'Génération...' : 'Générer'}
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={!forecastData || forecastData.length === 0}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="animate-pulse">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                    <div className="h-6 bg-muted rounded w-1/2"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="pt-6">
              <div className="animate-pulse h-64 bg-muted rounded"></div>
            </CardContent>
          </Card>
        </div>
      ) : forecastData && forecastData.length > 0 ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Prévision 3 mois</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(
                    forecastData.slice(0, 3).reduce((sum, item) => sum + item.pred, 0),
                    currency
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Cumul sur 3 mois
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Prévision 6 mois</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(
                    forecastData.reduce((sum, item) => sum + item.pred, 0),
                    currency
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Cumul sur 6 mois
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Score de fiabilité</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold">{reliability}%</div>
                  <Badge variant={reliability >= 70 ? "default" : reliability >= 50 ? "secondary" : "outline"}>
                    {reliability >= 70 ? "Élevé" : reliability >= 50 ? "Moyen" : "Faible"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Basé sur l'historique disponible
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Graphique */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Évolution et prévisions
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {reliability < 60 
                  ? "💡 Prévisions basées sur une moyenne mobile (données limitées)"
                  : "🤖 Prévisions basées sur l'intelligence artificielle"
                }
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={forecastData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6B7280" 
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#6B7280" 
                      fontSize={12}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                      tickLine={false}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        formatCurrency(value, currency), 
                        name === 'pred' ? 'Prévision' : 
                        name === 'lower' ? 'Borne inférieure' : 
                        name === 'upper' ? 'Borne supérieure' : name
                      ]}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="pred" 
                      stroke="#3B82F6" 
                      strokeWidth={2}
                      name="Prévision"
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="lower" 
                      stroke="#94A3B8" 
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      name="Borne inférieure"
                      dot={false}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="upper" 
                      stroke="#94A3B8" 
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      name="Borne supérieure"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Tableau détaillé */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Détail des prévisions mensuelles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Mois</th>
                      <th className="text-right py-2">Prévision</th>
                      <th className="text-right py-2">Borne inf.</th>
                      <th className="text-right py-2">Borne sup.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecastData.map((item, index) => (
                      <tr key={item.month} className="border-b">
                        <td className="py-2 font-medium">
                          {new Date(item.month).toLocaleDateString('fr-FR', {
                            month: 'long',
                            year: 'numeric'
                          })}
                        </td>
                        <td className="text-right py-2 font-semibold">
                          {formatCurrency(item.pred, currency)}
                        </td>
                        <td className="text-right py-2 text-muted-foreground">
                          {formatCurrency(item.lower, currency)}
                        </td>
                        <td className="text-right py-2 text-muted-foreground">
                          {formatCurrency(item.upper, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Aucune prévision disponible</h3>
              <p className="text-muted-foreground mb-4">
                Cliquez sur "Générer" pour créer vos prévisions de chiffre d'affaires
              </p>
              <Button onClick={handleGenerateForecast} disabled={isGenerating}>
                <TrendingUp className="h-4 w-4 mr-2" />
                {isGenerating ? 'Génération...' : 'Générer les prévisions'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};