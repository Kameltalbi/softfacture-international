
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Download, FileText } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthlyRevenueReport } from '@/hooks/useReports';
import { useReportExport } from '@/hooks/useReportExport';

interface MonthlyRevenueReportProps {
  period: {
    start?: Date;
    end?: Date;
  };
}

export function MonthlyRevenueReport({ period }: MonthlyRevenueReportProps) {
  const { currency } = useCurrency();
  const currentYear = period.start ? period.start.getFullYear() : new Date().getFullYear();
  const { data: monthlyData = [], isLoading } = useMonthlyRevenueReport(currentYear);
  const { exportToCSV, exportToPDF } = useReportExport();

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString(undefined, { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const handlePDFExport = () => {
    if (!monthlyData?.length) return;
    const data = monthlyData.map(item => ({
      'Mois': item.month,
      'CA HT': formatCurrency(item.totalHT)
    }));
    exportToPDF('Rapport CA Mensuel', data);
  };

  const handleCSVExport = () => {
    if (!monthlyData?.length) return;
    const data = monthlyData.map(item => ({
      mois: item.month,
      ca_ht: item.totalHT
    }));
    exportToCSV(data, 'rapport-ca-mensuel');
  };

  if (isLoading) {
    return <div className="text-center py-8">Chargement des données...</div>;
  }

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
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" stroke="#666" />
            <YAxis stroke="#666" tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
            <Tooltip 
              formatter={(value: number) => [formatCurrency(value), 'CA HT']}
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e0e0e0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Bar dataKey="totalHT" fill="#6A9C89" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mois</TableHead>
              <TableHead className="text-right">CA HT</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {monthlyData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={2} className="text-center text-muted-foreground py-8">
                  Aucune donnée disponible pour cette année
                </TableCell>
              </TableRow>
            ) : (
              monthlyData.map((data) => (
                <TableRow key={data.month}>
                  <TableCell className="font-medium">{data.month}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(data.totalHT)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
