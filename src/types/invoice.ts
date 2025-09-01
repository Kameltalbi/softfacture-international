export type InvoiceStatus = 'unpaid' | 'sent' | 'paid' | 'cancelled';

export interface Invoice {
  id: string;
  number: string;
  client: string;
  amount: number;
  status: InvoiceStatus;
}

export const statusLabels = {
  unpaid: { label: 'Non payée', variant: 'secondary' as const },
  sent: { label: 'Envoyée', variant: 'default' as const },
  paid: { label: 'Payée', variant: 'success' as const },
  cancelled: { label: 'Annulée', variant: 'destructive' as const }
};

export const months = [
  { value: 1, label: 'Janvier' },
  { value: 2, label: 'Février' },
  { value: 3, label: 'Mars' },
  { value: 4, label: 'Avril' },
  { value: 5, label: 'Mai' },
  { value: 6, label: 'Juin' },
  { value: 7, label: 'Juillet' },
  { value: 8, label: 'Août' },
  { value: 9, label: 'Septembre' },
  { value: 10, label: 'Octobre' },
  { value: 11, label: 'Novembre' },
  { value: 12, label: 'Décembre' },
];