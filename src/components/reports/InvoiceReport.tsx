
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Download, FileText } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useInvoiceReport } from '@/hooks/useInvoiceReport';
import { useReportExport } from '@/hooks/useReportExport';

interface InvoiceReportProps {
  period: {
    start?: Date;
    end?: Date;
  };
}

export function InvoiceReport({ period }: InvoiceReportProps) {
  const { currency } = useCurrency();
  const { data: invoices, isLoading, error } = useInvoiceReport(period);
  const { exportToCSV, exportToPDF } = useReportExport();

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('fr-FR', { 
      minimumFractionDigits: currency.decimal_places, 
      maximumFractionDigits: currency.decimal_places 
    })} ${currency.symbol}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Payée</Badge>;
      case 'sent':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Envoyée</Badge>;
      case 'unpaid':
        return <Badge variant="secondary" className="bg-red-100 text-red-800">Non payée</Badge>;
      case 'cancelled':
        return <Badge variant="secondary" className="bg-gray-100 text-gray-800">Annulée</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N° Facture</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Montant TTC</TableHead>
                <TableHead>Payé</TableHead>
                <TableHead>Restant</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 3 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive">Erreur lors du chargement des factures</p>
      </div>
    );
  }

  const handlePDFExport = () => {
    if (!invoices?.length) return;
    const data = invoices.map(invoice => ({
      'N° Facture': invoice.invoice_number,
      'Date': invoice.date,
      'Client': invoice.client_name,
      'Montant TTC': formatCurrency(invoice.total_amount),
      'Payé': formatCurrency(invoice.amount_paid),
      'Restant': formatCurrency(invoice.remaining_amount),
      'Statut': invoice.status === 'paid' ? 'Payée' : invoice.status === 'sent' ? 'Envoyée' : invoice.status === 'unpaid' ? 'Non payée' : 'Annulée'
    }));
    exportToPDF('Rapport des Factures', data);
  };

  const handleCSVExport = () => {
    if (!invoices?.length) return;
    const data = invoices.map(invoice => ({
      numero: invoice.invoice_number,
      date: invoice.date,
      client: invoice.client_name,
      montant_ttc: invoice.total_amount,
      paye: invoice.amount_paid,
      restant: invoice.remaining_amount,
      statut: invoice.status
    }));
    exportToCSV(data, 'rapport-factures');
  };

  if (!invoices || invoices.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Aucune facture trouvée pour cette période</p>
      </div>
    );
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
              <TableHead>N° Facture</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Montant TTC</TableHead>
              <TableHead>Payé</TableHead>
              <TableHead>Restant</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                <TableCell>{invoice.date}</TableCell>
                <TableCell>{invoice.client_name}</TableCell>
                <TableCell>{formatCurrency(invoice.total_amount)}</TableCell>
                <TableCell>{formatCurrency(invoice.amount_paid)}</TableCell>
                <TableCell>{formatCurrency(invoice.remaining_amount)}</TableCell>
                <TableCell>{getStatusBadge(invoice.status)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="text-sm text-muted-foreground">
        Total des factures : {invoices.length} • 
        Total TTC : {formatCurrency(invoices.reduce((sum, inv) => sum + inv.total_amount, 0))}
      </div>
    </div>
  );
}
