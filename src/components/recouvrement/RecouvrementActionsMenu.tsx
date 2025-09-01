import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Plus, CreditCard, DollarSign, History, Banknote, Wallet, ArrowDownUp } from 'lucide-react';

interface RecouvrementActionsMenuProps {
  invoice: {
    id: string;
    invoice_number: string;
    remaining_balance: number;
  };
  onAddPayment: () => void;
  onFullPaymentCheque: () => void;
  onFullPaymentVirement: () => void;
  onFullPaymentEspeces: () => void;
  onFullPaymentCarte: () => void;
  onFullPaymentPrelevement: () => void;
  onViewHistory: () => void;
}

export function RecouvrementActionsMenu({
  invoice,
  onAddPayment,
  onFullPaymentCheque,
  onFullPaymentVirement,
  onFullPaymentEspeces,
  onFullPaymentCarte,
  onFullPaymentPrelevement,
  onViewHistory
}: RecouvrementActionsMenuProps) {
  const isFullyPaid = invoice.remaining_balance <= 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <span className="sr-only">Ouvrir le menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem 
          onClick={onAddPayment}
          disabled={isFullyPaid}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Paiement Partiel</span>
        </DropdownMenuItem>
        
        {!isFullyPaid && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={onFullPaymentCheque}
              className="flex items-center gap-2 text-green-700"
            >
              <CreditCard className="h-4 w-4" />
              <span>Paiement total - Chèque</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={onFullPaymentVirement}
              className="flex items-center gap-2 text-blue-700"
            >
              <DollarSign className="h-4 w-4" />
              <span>Paiement total - Virement</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={onFullPaymentEspeces}
              className="flex items-center gap-2 text-orange-700"
            >
              <Banknote className="h-4 w-4" />
              <span>Paiement total - Espèces</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={onFullPaymentCarte}
              className="flex items-center gap-2 text-purple-700"
            >
              <Wallet className="h-4 w-4" />
              <span>Paiement total - Carte bancaire</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={onFullPaymentPrelevement}
              className="flex items-center gap-2 text-indigo-700"
            >
              <ArrowDownUp className="h-4 w-4" />
              <span>Paiement total - Prélèvement</span>
            </DropdownMenuItem>
          </>
        )}
        
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={onViewHistory}
          className="flex items-center gap-2"
        >
          <History className="h-4 w-4" />
          <span>Voir l'historique</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}