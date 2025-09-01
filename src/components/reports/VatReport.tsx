import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileText } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useVatReport } from '@/hooks/useVatReport';
import { Skeleton } from '@/components/ui/skeleton';
import { Receipt, TrendingUp } from 'lucide-react';
import { useReportExport } from '@/hooks/useReportExport';

interface VatReportProps {
  period: {
    start?: Date;
    end?: Date;
  };
}

export function VatReport({ period }: VatReportProps) {
  const { currency } = useCurrency();
  const { data: vatData, isLoading, error } = useVatReport(period);
  const { exportToCSV, exportToPDF } = useReportExport();

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('fr-FR', { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const handlePDFExport = () => {
    if (!vatData?.length) return;
    const data = vatData.map(monthData => ({
      'Période': `${monthData.month} ${monthData.year}`,
      'Base HT': formatCurrency(monthData.totalHT),
      'TVA Collectée': formatCurrency(monthData.vatAmount),
      'Total TTC': formatCurrency(monthData.totalTTC),
      'Factures': monthData.invoiceCount
    }));
    exportToPDF('Rapport TVA Collectée', data);
  };

  const handleCSVExport = () => {
    if (!vatData?.length) return;
    const data = vatData.map(monthData => ({
      periode: `${monthData.month} ${monthData.year}`,
      base_ht: monthData.totalHT,
      tva_collectee: monthData.vatAmount,
      total_ttc: monthData.totalTTC,
      nb_factures: monthData.invoiceCount
    }));
    exportToCSV(data, 'rapport-tva-collectee');
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-6 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="h-64">
          <Skeleton className="w-full h-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive">Erreur lors du chargement des données TVA</p>
      </div>
    );
  }

  if (!vatData || vatData.length === 0) {
    return (
      <div className="text-center py-8">
        <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
        <p className="text-muted-foreground">Aucune donnée TVA disponible pour cette période</p>
      </div>
    );
  }

  const totalVat = vatData.reduce((sum, data) => sum + data.vatAmount, 0);
  const totalHT = vatData.reduce((sum, data) => sum + data.totalHT, 0);
  const totalInvoices = vatData.reduce((sum, data) => sum + data.invoiceCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2 mb-4">
        <Button variant="outline" size="sm" className="gap-2" onClick={handlePDFExport}>
          <FileText className="h-4 w-4" />
          PDF
        </Button>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleCSVExport}>
          <Download className="h-4 w-4" />
          CSV
        </Button>
      </div>
      {/* Statistiques générales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">TVA Collectée Totale</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalVat)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">Base HT Totale</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalHT)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">Factures Traitées</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalInvoices}</div>
          </CardContent>
        </Card>
      </div>

      {/* Graphique de la TVA par mois - Seulement si plusieurs mois */}
      {vatData.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Évolution mensuelle de la TVA collectée</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vatData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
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
                    formatter={(value: number) => [formatCurrency(value), 'TVA Collectée']}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Bar 
                    dataKey="vatAmount" 
                    fill="#10B981" 
                    radius={[4, 4, 0, 0]}
                    name="TVA Collectée"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Message pour période unique */}
      {vatData.length === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>TVA collectée pour la période sélectionnée</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="text-4xl font-bold text-green-600 mb-2">
                {formatCurrency(vatData[0].vatAmount)}
              </div>
              <p className="text-muted-foreground">
                TVA collectée pour {vatData[0].month} {vatData[0].year}
              </p>
              <div className="mt-4 text-sm text-muted-foreground">
                💡 Sélectionnez une période plus large ou changez le filtre pour voir l'évolution mensuelle
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tableau détaillé */}
      <Card>
        <CardHeader>
          <CardTitle>Détail de la TVA collectée par mois</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Période</TableHead>
                  <TableHead className="text-right">Base HT</TableHead>
                  <TableHead className="text-right">TVA Collectée</TableHead>
                  <TableHead className="text-right">Total TTC</TableHead>
                  <TableHead className="text-center">Factures</TableHead>
                  <TableHead>Détail par taux</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vatData.map((monthData, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {monthData.month} {monthData.year}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(monthData.totalHT)}
                    </TableCell>
                    <TableCell className="text-right font-medium text-green-600">
                      {formatCurrency(monthData.vatAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(monthData.totalTTC)}
                    </TableCell>
                    <TableCell className="text-center">
                      {monthData.invoiceCount}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs space-y-1">
                        {monthData.vatByRate.map((vatRate, i) => (
                          <div key={i} className="flex justify-between">
                            <span>{vatRate.rate}%:</span>
                            <span>{formatCurrency(vatRate.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}