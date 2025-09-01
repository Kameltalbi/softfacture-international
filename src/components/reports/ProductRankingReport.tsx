
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Download, FileText } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useProductRankingReport } from '@/hooks/useReports';
import { useReportExport } from '@/hooks/useReportExport';

interface ProductRankingReportProps {
  period: {
    start?: Date;
    end?: Date;
  };
}

export function ProductRankingReport({ period }: ProductRankingReportProps) {
  const { currency } = useCurrency();
  const { data: products = [], isLoading } = useProductRankingReport(period);
  const { exportToCSV, exportToPDF } = useReportExport();

  const maxRevenue = products.length > 0 ? Math.max(...products.map(p => p.totalHT)) : 0;

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString(undefined, { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const handlePDFExport = () => {
    if (!products?.length) return;
    const data = products.map((product, index) => ({
      'Rang': `#${index + 1}`,
      'Produit': product.name,
      'Quantité': product.quantity,
      'CA HT': formatCurrency(product.totalHT)
    }));
    exportToPDF('Classement des Produits', data);
  };

  const handleCSVExport = () => {
    if (!products?.length) return;
    const data = products.map((product, index) => ({
      rang: index + 1,
      produit: product.name,
      quantite: product.quantity,
      ca_ht: product.totalHT
    }));
    exportToCSV(data, 'classement-produits');
  };

  if (isLoading) {
    return <div className="text-center py-8">Chargement des données...</div>;
  }

  return (
    <div className="space-y-4">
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
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rang</TableHead>
              <TableHead>Produit</TableHead>
              <TableHead className="text-right">Quantité</TableHead>
              <TableHead className="text-right">CA HT</TableHead>
              <TableHead className="w-[120px]">Performance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  Aucune donnée disponible pour cette période
                </TableCell>
              </TableRow>
            ) : (
              products.map((product, index) => (
                <TableRow key={index}>
                  <TableCell className="font-bold text-lg">#{index + 1}</TableCell>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="text-right">{product.quantity}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(product.totalHT)}</TableCell>
                  <TableCell>
                    <Progress 
                      value={maxRevenue > 0 ? (product.totalHT / maxRevenue) * 100 : 0} 
                      className="h-2"
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {products.length > 0 && (
        <div className="text-sm text-muted-foreground">
          Total CA HT : {formatCurrency(products.reduce((sum, prod) => sum + prod.totalHT, 0))}
        </div>
      )}
    </div>
  );
}
