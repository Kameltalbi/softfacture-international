import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SimplePDFGenerator } from '@/components/pdf/SimplePDFGenerator';
import { InvoiceActionsMenu } from './InvoiceActionsMenu';
import { statusLabels, InvoiceStatus, months } from '@/types/invoice';

interface InvoicesTableProps {
  invoices: any[];
  customTaxes: any[];
  organization: any;
  globalSettings: any;
  currency: any;
  selectedYear: number;
  selectedMonth: number;
  onEditInvoice: (invoice: any) => void;
  onDuplicateInvoice: (invoice: any) => void;
  
  onCancelInvoice: (invoice: any) => void;
  onChangeStatus: (invoice: any, status: 'sent' | 'paid' | 'cancelled') => void;
  onSignInvoice: (invoice: any) => void;
  onPaymentRecorded: (paymentData: any) => void;
  onEmailSent: (emailData: any) => void;
  onPreviewInvoice: (invoice: any, settings: any) => void;
}

export function InvoicesTable({
  invoices,
  customTaxes,
  organization,
  globalSettings,
  currency,
  selectedYear,
  selectedMonth,
  onEditInvoice,
  onDuplicateInvoice,
  onCancelInvoice,
  onChangeStatus,
  onSignInvoice,
  onPaymentRecorded,
  onEmailSent,
  onPreviewInvoice
}: InvoicesTableProps) {
  const formatCurrency = (amount: number, invoiceCurrency = null) => {
    const currencyToUse = invoiceCurrency || currency;
    return `${amount.toLocaleString('fr-FR', { 
      minimumFractionDigits: currencyToUse.decimal_places, 
      maximumFractionDigits: currencyToUse.decimal_places 
    })} ${currencyToUse.symbol}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Liste des factures</CardTitle>
        <CardDescription>
          Consultez et gérez toutes vos factures pour {months.find(m => m.value === selectedMonth)?.label} {selectedYear}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Numéro</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id} className="hover:bg-neutral-50">
                <TableCell className="font-mono">
                  {(() => {
                    const currentStatus = invoice.statut || invoice.status;
                    if (currentStatus === 'unpaid' && !invoice.invoice_number) {
                      return <span className="text-neutral-400 italic">Numéro à générer</span>;
                    }
                    return invoice.invoice_number || '-';
                  })()}
                </TableCell>
                <TableCell>
                  {invoice.date ? new Date(invoice.date).toLocaleDateString('fr-FR') : '-'}
                </TableCell>
                <TableCell>
                  <div>
                    <span className="font-medium">{invoice.clients?.name}</span>
                    {invoice.clients?.company && (
                      <div className="text-sm text-neutral-500">{invoice.clients.company}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {formatCurrency(invoice.total_amount, invoice.currencies)}
                </TableCell>
                <TableCell>
                  <Badge variant={
                    invoice.is_signed && invoice.statut !== 'unpaid'
                      ? 'info' 
                      : (() => {
                          // Calculer le statut réel basé sur les paiements
                          const currentStatus = invoice.statut || invoice.status;
                          const amountPaid = invoice.amount_paid || 0;
                          const totalAmount = invoice.total_amount || 0;
                          
                          // Si la facture est non payée, garder ce statut
                          if (currentStatus === 'unpaid') {
                            return statusLabels['unpaid']?.variant || 'secondary';
                          }
                          
                          // Calculer le statut basé sur les paiements
                          if (amountPaid >= totalAmount && totalAmount > 0) {
                            return statusLabels['paid']?.variant || 'default';
                          } else if (amountPaid > 0) {
                            return statusLabels['partially_paid']?.variant || 'outline';
                          } else if (currentStatus === 'validee' || currentStatus === 'validated') {
                            // Facture validée mais non payée - orange rougeâtre
                            return 'destructive';
                          } else {
                            return statusLabels[currentStatus]?.variant || 'secondary';
                          }
                        })()
                  }>
                    {(() => {
                      const currentStatus = invoice.statut || invoice.status;
                      const amountPaid = invoice.amount_paid || 0;
                      const totalAmount = invoice.total_amount || 0;
                      
                      // Une facture ne peut être signée que si elle n'est pas non payée
                      if (invoice.is_signed && invoice.statut !== 'unpaid') {
                        return 'Signée';
                      }
                      
                      // Si la facture est non payée, garder ce statut
                      if (currentStatus === 'unpaid') {
                        return statusLabels['unpaid']?.label || 'Non payée';
                      }
                      
                      // Calculer le statut basé sur les paiements
                      if (amountPaid >= totalAmount && totalAmount > 0) {
                        return 'Payée';
                      } else if (amountPaid > 0) {
                        return 'Payée P.';
                      } else if (currentStatus === 'validee' || currentStatus === 'validated') {
                        // Facture validée mais non payée
                        return 'Non payée';
                      } else {
                        return statusLabels[currentStatus]?.label || currentStatus;
                      }
                    })()}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <InvoiceActionsMenu
                    invoice={{
                      id: invoice.id,
                      number: invoice.invoice_number,
                      client: invoice.clients?.name || '',
                      amount: invoice.total_amount,
                      paidAmount: invoice.amount_paid || 0,
                      status: invoice.status || invoice.statut,
                      statut: invoice.status || invoice.statut,
                      is_signed: invoice.is_signed
                    }}
                    pdfComponent={
                      <SimplePDFGenerator 
                        invoice={invoice} 
                        organization={organization}
                        customTaxes={customTaxes}
                        globalSettings={{
                          ...globalSettings,
                          // Utiliser les paramètres spécifiques de la facture s'ils existent
                          show_discount: invoice.invoiceSettings?.useDiscount ?? globalSettings?.show_discount,
                          use_vat: invoice.use_vat ?? globalSettings?.use_vat
                        }}
                        currency={currency}
                      />
                    }
                    onChangeStatus={(status) => onChangeStatus(invoice, status)}
                    onEdit={() => onEditInvoice(invoice)}
                    onDuplicate={() => onDuplicateInvoice(invoice)}
                    onCancel={() => onCancelInvoice(invoice)}
                    onEmailSent={onEmailSent}
                    onSign={() => onSignInvoice(invoice)}
                    onReactivate={() => {}}
                    hasSignature={true}
                  />
                </TableCell>
              </TableRow>
            ))}
            {invoices.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-neutral-500">
                  Aucune facture ne correspond à votre recherche
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}