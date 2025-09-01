import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Eye, Edit, Download, Send, Trash2, FileText, CheckCircle } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { AvoirPDF } from '@/components/pdf/AvoirPDF';

interface Avoir {
  id: string;
  number: string;
  type: 'facture_liee' | 'economique';
  invoiceNumber?: string;
  clientName: string;
  amount: number;
  date: string;
  status: 'draft' | 'validated' | 'sent' | 'cancelled';
  notes?: string;
}


interface AvoirActionsMenuProps {
  avoir: Avoir;
  onView?: (avoir: Avoir) => void;
  onEdit?: (avoir: Avoir) => void;
  onSend?: (avoir: Avoir) => void;
  onDelete?: (avoir: Avoir) => void;
  onValidate?: (avoir: Avoir) => void;
  onDuplicate?: (avoir: Avoir) => void;
  onSign?: (avoir: Avoir) => void;
  getPDFData: (avoir: Avoir) => any;
}

export function AvoirActionsMenu({
  avoir,
  onView,
  onEdit,
  onSend,
  onDelete,
  onValidate,
  onDuplicate,
  onSign,
  getPDFData
}: AvoirActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isDraft = avoir.status === 'draft';

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Ouvrir le menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {isDraft ? (
          <DropdownMenuItem 
            onClick={() => {
              onEdit?.(avoir);
              setIsOpen(false);
            }}
            className="cursor-pointer"
          >
            <Edit className="mr-2 h-4 w-4" />
            Modifier
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem 
            onClick={() => {
              onView?.(avoir);
              setIsOpen(false);
            }}
            className="cursor-pointer"
          >
            <Eye className="mr-2 h-4 w-4" />
            Afficher
          </DropdownMenuItem>
        )}
        
        {isDraft && (
          <DropdownMenuItem 
            onClick={() => {
              onValidate?.(avoir);
              setIsOpen(false);
            }}
            className="cursor-pointer text-green-600 focus:text-green-600"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Valider
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem 
          onClick={() => {
            onSend?.(avoir);
            setIsOpen(false);
          }}
          className="cursor-pointer"
        >
          <Send className="mr-2 h-4 w-4" />
          Envoyer par email
        </DropdownMenuItem>

        <PDFDownloadLink
          document={<AvoirPDF {...getPDFData(avoir)} />}
          fileName={`${avoir.number}.pdf`}
        >
          <DropdownMenuItem className="cursor-pointer">
            <Download className="mr-2 h-4 w-4" />
            Télécharger PDF
          </DropdownMenuItem>
        </PDFDownloadLink>

        <DropdownMenuItem 
          onClick={() => {
            onDuplicate?.(avoir);
            setIsOpen(false);
          }}
          className="cursor-pointer"
        >
          <FileText className="mr-2 h-4 w-4" />
          Dupliquer
        </DropdownMenuItem>

        <DropdownMenuItem 
          onClick={() => {
            onSign?.(avoir);
            setIsOpen(false);
          }}
          className="cursor-pointer"
        >
          <CheckCircle className="mr-2 h-4 w-4" />
          Signer
        </DropdownMenuItem>

        {isDraft && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => {
                onDelete?.(avoir);
                setIsOpen(false);
              }}
              className="cursor-pointer text-red-600 focus:text-red-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Supprimer
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}