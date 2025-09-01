
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ReportFilters } from '@/components/reports/ReportFilters';
import { ProductRankingReport } from '@/components/reports/ProductRankingReport';
import { useReportExport } from '@/hooks/useReportExport';
import { useProductRankingReport } from '@/hooks/useReports';
import { useCurrency } from '@/contexts/CurrencyContext';

const ProductRankingReportPage = () => {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [periodType, setPeriodType] = useState<'monthly' | 'custom'>('monthly');
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  
  const { exportToCSV, exportToPDF } = useReportExport();
  const { currency } = useCurrency();

  const getCurrentPeriod = () => {
    if (periodType === 'monthly') {
      return {
        start: new Date(selectedYear, selectedMonth - 1, 1),
        end: new Date(selectedYear, selectedMonth, 0)
      };
    }
    return {
      start: startDate,
      end: endDate
    };
  };

  const { data: products = [] } = useProductRankingReport(getCurrentPeriod());

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('fr-FR', { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const handlePDFExport = () => {
    if (!products || products.length === 0) return;
    
    const exportData = products.map((product, index) => ({
      'Rang': `#${index + 1}`,
      'Produit': product.name,
      'Quantité': product.quantity.toString(),
      'CA HT': formatCurrency(product.totalHT),
      'CA TTC': formatCurrency(product.totalTTC)
    }));
    
    exportToPDF('Classement des Produits', exportData);
  };

  const handleCSVExport = () => {
    if (!products || products.length === 0) return;
    
    const exportData = products.map((product, index) => ({
      rang: index + 1,
      produit: product.name,
      quantite: product.quantity,
      ca_ht: product.totalHT,
      ca_ttc: product.totalTTC
    }));
    
    exportToCSV(exportData, `rapport-classement-${selectedYear}-${selectedMonth}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button 
          variant="outline" 
          onClick={() => navigate('/reports')}
          style={{ borderColor: '#D96C4F', color: '#D96C4F' }}
          className="hover:bg-[#D96C4F] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Retour
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Classement des Produits</h1>
          <p className="text-muted-foreground">
            Produits classés par chiffre d'affaires décroissant
          </p>
        </div>
      </div>

      <ReportFilters
        periodType={periodType}
        setPeriodType={setPeriodType}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Top des produits</CardTitle>
              <CardDescription>Classement de vos meilleurs produits et services</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={handlePDFExport}>
                <FileText className="h-4 w-4" />
                PDF
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={handleCSVExport}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ProductRankingReport period={getCurrentPeriod()} />
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductRankingReportPage;
