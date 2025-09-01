
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  MoreHorizontal, 
  CheckCircle, 
  Printer, 
  Mail, 
  Repeat, 
  Edit, 
  PenTool,
  Ban,
  RotateCcw
} from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { EmailModal } from '@/components/modals/EmailModal';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface InvoiceActionsMenuProps {
  invoice: {
    id: string;
    number: string;
    client: string;
    amount: number;
    paidAmount?: number;
    status: 'unpaid' | 'sent' | 'paid' | 'overdue' | 'partially_paid' | 'validated' | 'signed' | 'cancelled';
    statut?: 'unpaid' | 'sent' | 'paid' | 'cancelled';
    is_signed?: boolean;
  };
  pdfComponent: React.ReactElement;
  onChangeStatus: (status: 'sent' | 'paid' | 'cancelled') => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onCancel: () => void;
  onReactivate: () => void;
  onEmailSent: (emailData: any) => void;
  onSign: () => void;
  hasSignature: boolean;
}

export function InvoiceActionsMenu({
  invoice,
  pdfComponent,
  onChangeStatus,
  onEdit,
  onDuplicate,
  onCancel,
  onReactivate,
  onEmailSent,
  onSign,
  hasSignature
}: InvoiceActionsMenuProps) {
  const { toast } = useToast();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showReactivateDialog, setShowReactivateDialog] = useState(false);

  const isFullyPaid = (invoice.status === 'paid') || (invoice.paidAmount && invoice.paidAmount >= invoice.amount);
  
  // Les factures "Non payées" ont le statut 'unpaid'
  const currentStatus = invoice.status;
  const canEdit = currentStatus === 'unpaid';
  const canModify = currentStatus === 'unpaid';
  const canSign = hasSignature && currentStatus !== 'cancelled';
  const canReactivate = currentStatus === 'cancelled';
  const isSigned = invoice.is_signed;

  const handleEmailSend = async (emailData: any) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-document-email', {
        body: {
          to: emailData.to,
          subject: emailData.subject,
          message: emailData.message,
          documentId: invoice.id,
          documentType: 'invoice',
          attachPdf: true
        }
      });

      if (error) throw error;

      toast({
        title: "Email envoyé",
        description: "La facture a été envoyée par email avec succès.",
      });
      
      onEmailSent(emailData);
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de l\'envoi de l\'email:', error);
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de l'envoi de l'email.",
        variant: "destructive",
      });
    }
    setShowEmailModal(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Ouvrir le menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {/* Actions de changement de statut pour les factures unpaid ou non payee */}
          {canEdit && (
            <>
              <DropdownMenuItem onClick={() => onChangeStatus('sent')}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Marquer comme envoyée
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onChangeStatus('paid')}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Marquer comme payée
              </DropdownMenuItem>
            </>
          )}
          
          <PDFDownloadLink
            document={pdfComponent}
            fileName={`${invoice.number}.pdf`}
          >
            {({ loading }) => (
              <DropdownMenuItem disabled={loading}>
                <Printer className="mr-2 h-4 w-4" />
                {loading ? 'Génération...' : 'Télécharger PDF'}
              </DropdownMenuItem>
            )}
          </PDFDownloadLink>

          <DropdownMenuItem onClick={() => setShowEmailModal(true)}>
            <Mail className="mr-2 h-4 w-4" />
            Envoyer par email
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onDuplicate}>
            <Repeat className="mr-2 h-4 w-4" />
            Dupliquer
          </DropdownMenuItem>

          {canSign && (
            <DropdownMenuItem 
              onClick={onSign}
              disabled={isSigned}
              className={isSigned ? "text-muted-foreground" : "text-primary"}
            >
              <PenTool className="mr-2 h-4 w-4" />
              {isSigned ? 'Signée' : 'Signer'}
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem 
            onClick={onEdit}
            disabled={!canModify}
          >
            <Edit className="mr-2 h-4 w-4" />
            Modifier
            {!canModify && <span className="ml-auto text-xs text-muted-foreground">(Lecture seule)</span>}
          </DropdownMenuItem>

          {canModify && (
            <DropdownMenuItem 
              onClick={() => setShowCancelDialog(true)}
              className="text-orange-600 focus:text-orange-600"
            >
              <Ban className="mr-2 h-4 w-4" />
              Annuler
            </DropdownMenuItem>
          )}

          {canReactivate && (
            <DropdownMenuItem 
              onClick={() => setShowReactivateDialog(true)}
              className="text-green-600 focus:text-green-600"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Réactiver
            </DropdownMenuItem>
          )}

        </DropdownMenuContent>
      </DropdownMenu>

      {/* Email Modal */}
      <EmailModal
        open={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        document={{
          id: invoice.id,
          number: invoice.number,
          client: invoice.client,
          type: 'Facture'
        }}
        onSend={handleEmailSend}
      />


      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Annuler la facture</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir annuler la facture {invoice.number} ?
              Cette action marquera la facture comme annulée mais la conservera dans l'historique.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Retour</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                onCancel();
                setShowCancelDialog(false);
              }}
              className="bg-orange-600 hover:bg-orange-700"
            >
              Annuler la facture
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reactivate Confirmation Dialog */}
      <AlertDialog open={showReactivateDialog} onOpenChange={setShowReactivateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Réactiver la facture</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir réactiver la facture {invoice.number} ?
              Cette action changera le statut de "annulée" à "non payée" et vous permettra de la modifier.
              Le numéro de facture restera le même.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Retour</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                onReactivate();
                setShowReactivateDialog(false);
              }}
              className="bg-green-600 hover:bg-green-700"
            >
              Réactiver la facture
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
