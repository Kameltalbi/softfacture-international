import React, { useMemo, useState } from "react";
import { useCreditNotes } from "@/hooks/useCreditNotes";
import { useClients } from "@/hooks/useClients";
import { useInvoicesData } from "@/hooks/useInvoicesData";
import { useAuth } from "@/hooks/useAuth";
import { useCustomTaxes } from "@/hooks/useCustomTaxes";
import { useCurrencies } from "@/hooks/useCurrencies";
import { calculateCreditNoteTaxes } from "@/utils/customTaxCalculations";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react";
import { CreditNoteModal } from "@/components/modals/CreditNoteModal";
import { AvoirActionsMenu } from "@/components/avoirs/AvoirActionsMenu";
import { useToast } from "@/hooks/use-toast";

/**
 * Page Avoirs (Credit Notes) - Utilise les vraies données de la base de données
 */

const fmt = (n: number) => new Intl.NumberFormat("fr-TN", { 
  minimumFractionDigits: 3, 
  maximumFractionDigits: 3 
}).format(Number(n || 0));

export default function CreditNotesPage() {
  const { creditNotes, loading, error, deleteCreditNote, createCreditNote, updateCreditNoteStatus } = useCreditNotes();
  const { clients } = useClients();
  const { invoices } = useInvoicesData();
  const { organization } = useAuth();
  const { customTaxes } = useCustomTaxes();
  const { currencies } = useCurrencies();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const filtered = useMemo(() => {
    return creditNotes.filter((cn) => {
      const clientName = cn.clients?.company || cn.clients?.name || "";
      const searchText = `${cn.credit_note_number || ""} ${clientName}`.toLowerCase();
      const matchesSearch = !search || searchText.includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || cn.status === statusFilter;
      const matchesClient = clientFilter === "all" || cn.client_id === clientFilter;
      return matchesSearch && matchesStatus && matchesClient;
    });
  }, [creditNotes, search, statusFilter, clientFilter]);

  const handleCreate = () => {
    setEditing(null);
    setShowModal(true);
  };

  const handleEdit = (creditNote: any) => {
    setEditing(creditNote);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cet avoir ?")) {
      await deleteCreditNote(id);
    }
  };

  const handleValidate = async (creditNote: any) => {
    if (confirm("Êtes-vous sûr de vouloir valider cet avoir ? Il ne pourra plus être modifié.")) {
      const result = await updateCreditNoteStatus(creditNote.id, 'validated');
      if (result.error) {
        console.error('Erreur lors de la validation:', result.error);
      } else {
        console.log("Avoir validé avec succès !");
      }
    }
  };

  const handleSend = async (creditNote: any) => {
    console.log('Envoi par email:', creditNote);
    // TODO: Implémenter l'envoi par email
  };

  const handleDuplicate = (creditNote: any) => {
    // Créer une copie de l'avoir sans l'ID et avec le statut draft
    const duplicatedData = {
      ...creditNote,
      id: undefined,
      credit_note_number: null,
      status: 'draft'
    };
    setEditing(duplicatedData);
    setShowModal(true);
  };

  const handleSign = async (creditNote: any) => {
    console.log('Signature de l\'avoir:', creditNote);
    // TODO: Implémenter la signature
  };

  const getPDFData = (creditNote: any) => {
    console.log('🔍 DEBUG - Credit note data:', creditNote);
    
    // Get primary currency
    const primaryCurrency = currencies.find(c => c.is_primary) || { code: 'DT', symbol: 'DT' };
    console.log('🔍 DEBUG - Primary currency:', primaryCurrency);
    
    // Calculate the subtotal from line items
    const subtotalHT = (creditNote.credit_note_items || []).reduce((sum: number, item: any) => {
      return sum + (item.total_price || 0);
    }, 0);

    console.log('🔍 DEBUG - Subtotal HT:', subtotalHT);
    console.log('🔍 DEBUG - Custom taxes used from creditNote:', creditNote.custom_taxes_used);
    console.log('🔍 DEBUG - Available custom taxes:', customTaxes);

    // Get custom taxes that were used for this credit note
    // Same logic as quotes - use the taxes that were selected
    let usedCustomTaxes = [];
    if (creditNote.custom_taxes_used && creditNote.custom_taxes_used.length > 0) {
      usedCustomTaxes = customTaxes?.filter(tax => 
        creditNote.custom_taxes_used.includes(tax.id)
      ) || [];
      console.log('🔍 DEBUG - Using selected custom taxes:', usedCustomTaxes.map(t => t.name));
    } else {
      // If no custom taxes were selected, don't show any
      usedCustomTaxes = [];
      console.log('🔍 DEBUG - No custom taxes selected, showing none');
    }

    console.log('🔍 DEBUG - Used custom taxes:', usedCustomTaxes);

    // Calculate custom taxes with negative amounts for credit notes - same logic as quotes
    const customTaxCalculations = calculateCreditNoteTaxes(subtotalHT, usedCustomTaxes, true);
    
    // For PDF generation, make all custom taxes negative
    const pdfCustomTaxCalculations = customTaxCalculations.map(tax => ({
      ...tax,
      amount: -Math.abs(tax.amount) // Ensure negative amount for PDF
    }));

    console.log('🔍 DEBUG - Custom tax calculations:', customTaxCalculations);

    const pdfData = {
      avoirData: {
        id: creditNote.id,
        number: creditNote.credit_note_number || '',
        type: creditNote.type,
        invoiceNumber: creditNote.original_invoice_id ? 
          invoices.find(inv => inv.id === creditNote.original_invoice_id)?.invoice_number : undefined,
        clientName: creditNote.clients?.name || '',
        amount: creditNote.total_amount,
        date: creditNote.date,
        status: creditNote.status,
        notes: creditNote.notes,
        items: (creditNote.credit_note_items || []).map((item: any) => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          vatRate: item.tax_rate,
          total: item.total_price
        }))
      },
      client: {
        name: creditNote.clients?.name || '',
        company: creditNote.clients?.company || '',
        address: creditNote.clients?.address || '',
        city: creditNote.clients?.city || '',
        postal_code: creditNote.clients?.postal_code || '',
        country: creditNote.clients?.country || '',
        email: creditNote.clients?.email || '',
        phone: creditNote.clients?.phone || '',
        vat_number: creditNote.clients?.vat_number || ''
      },
      company: {
        name: organization?.name || '',
        address: organization?.address || '',
        email: organization?.email || '',
        phone: organization?.phone || '',
        logo: organization?.logo_url || '',
        vat_number: organization?.vat_number || ''
      },
      settings: {
        showVat: true,
        showDiscount: true,
        currency: primaryCurrency.code,
        amountInWords: true
      },
      customTaxes: pdfCustomTaxCalculations
    };

    console.log('🔍 DEBUG - Final PDF data:', pdfData);
    return pdfData;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Chargement des avoirs...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-2">Erreur lors du chargement</p>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Avoirs</h1>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Créer un avoir
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            placeholder="Rechercher (numéro, client)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Tous statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous statuts</SelectItem>
              <SelectItem value="draft">Brouillon</SelectItem>
              <SelectItem value="validated">Validé</SelectItem>
              <SelectItem value="sent">Envoyé</SelectItem>
              <SelectItem value="cancelled">Annulé</SelectItem>
            </SelectContent>
          </Select>

          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Tous clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous clients</SelectItem>
              {clients.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.company || client.name} {client.company && client.name && `(${client.name})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div />
        </div>
      </div>

      {/* Tableau */}
      <div className="max-w-7xl mx-auto px-4 pb-12">
        <div className="overflow-hidden rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Numéro</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Client</th>
                <th className="text-right px-4 py-3">Montant TTC</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="text-left px-4 py-3">Statut</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    {creditNotes.length === 0 
                      ? "Aucun avoir créé pour le moment."
                      : "Aucun avoir ne correspond aux filtres appliqués."
                    }
                  </td>
                </tr>
              )}
              {filtered.map((creditNote) => (
                <tr key={creditNote.id} className="border-t hover:bg-muted/50">
                  <td className="px-4 py-3 font-medium">
                    {creditNote.credit_note_number || (
                      <span className="text-muted-foreground">(brouillon)</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(creditNote.date).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="px-4 py-3">
                    {creditNote.clients?.company || creditNote.clients?.name}
                    {creditNote.clients?.company && creditNote.clients?.name && (
                      <span className="text-muted-foreground"> ({creditNote.clients.name})</span>
                    )}
                  </td>
                   <td className="px-4 py-3 text-right font-medium">
                     {fmt(creditNote.total_amount)} {currencies.find(c => c.is_primary)?.code || 'DT'}
                   </td>
                  <td className="px-4 py-3">
                    <StatusBadge type={creditNote.type} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={creditNote.status} />
                  </td>
                  <td className="px-4 py-3">
                    <AvoirActionsMenu
                      avoir={{
                        id: creditNote.id,
                        number: creditNote.credit_note_number || '',
                        type: creditNote.type,
                        clientName: creditNote.clients?.name || '',
                        amount: creditNote.total_amount,
                        date: creditNote.date,
                        status: creditNote.status as 'draft' | 'validated' | 'sent' | 'cancelled',
                        notes: creditNote.notes
                      }}
                      onView={() => handleEdit(creditNote)}
                      onEdit={() => handleEdit(creditNote)}
                      onValidate={() => handleValidate(creditNote)}
                      onSend={() => handleSend(creditNote)}
                      onDelete={() => handleDelete(creditNote.id)}
                      onDuplicate={() => handleDuplicate(creditNote)}
                      onSign={() => handleSign(creditNote)}
                      getPDFData={() => getPDFData(creditNote)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <CreditNoteModal
          open={showModal}
          onClose={() => setShowModal(false)}
          creditNote={editing}
          onSave={async (data) => {
            console.log('🔍 Avoirs - Credit note data from modal:', data);
            console.log('🔍 Avoirs - Settings from modal:', data.settings);
            console.log('🔍 Avoirs - Custom taxes used:', data.settings?.customTaxesUsed);
            
            // Convertir les données du modal au format attendu par la base de données
            const creditNoteData = {
              credit_note_number: data.number,
              client_id: data.client?.id,
              original_invoice_id: data.originalInvoiceNumber ? 
                invoices.find(inv => inv.invoice_number === data.originalInvoiceNumber)?.id : null,
              type: (data.type === 'libre' ? 'economique' : 'facture_liee') as 'facture_liee' | 'economique',
              date: data.date,
              reason: data.reason,
              subtotal: data.totals.subtotalHT,
              tax_amount: data.totals.totalVAT,
              total_amount: data.totals.totalTTC,
              status: 'draft',
              notes: data.notes,
              custom_taxes_used: data.settings?.customTaxesUsed || []
            };

            console.log('🔍 Avoirs - Credit note data for database:', creditNoteData);

            // Convertir les items
            const items = data.items.map((item: any) => ({
              description: item.description,
              quantity: item.quantity,
              unit_price: item.unitPrice,
              tax_rate: item.vatRate,
              total_price: item.total,
              product_id: item.productId || null
            }));

            try {
              if (editing) {
                // Mise à jour (TODO: implémenter updateCreditNote si nécessaire)
                console.log('Mise à jour non implémentée pour le moment');
              } else {
                // Création
                const result = await createCreditNote(creditNoteData, items);
                if (result.error) {
                  console.error('Erreur lors de la création de l\'avoir:', result.error);
                  alert('Erreur lors de la création de l\'avoir: ' + result.error);
                  return;
                }
                console.log('Avoir créé avec succès !');
              }
              setShowModal(false);
              setEditing(null);
            } catch (error) {
              console.error('Erreur lors de la sauvegarde:', error);
              alert('Erreur lors de la sauvegarde');
            }
          }}
        />
      )}
    </div>
  );
}

function StatusBadge({ status, type }: { status?: string | null; type?: string }) {
  if (type) {
    const typeMap = {
      'facture_liee': { label: "Facture liée", className: "bg-blue-100 text-blue-800" },
      'economique': { label: "Économique", className: "bg-green-100 text-green-800" },
    };
    const typeInfo = typeMap[type as keyof typeof typeMap] || { label: type, className: "bg-gray-100 text-gray-800" };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${typeInfo.className}`}>
        {typeInfo.label}
      </span>
    );
  }

  const statusMap = {
    'draft': { label: "Brouillon", className: "bg-gray-100 text-gray-800" },
    'validated': { label: "Validé", className: "bg-green-100 text-green-800" },
    'sent': { label: "Envoyé", className: "bg-blue-100 text-blue-800" },
    'cancelled': { label: "Annulé", className: "bg-red-100 text-red-800" },
  };
  
  const statusInfo = statusMap[status as keyof typeof statusMap] || { label: status || "Inconnu", className: "bg-gray-100 text-gray-800" };
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.className}`}>
      {statusInfo.label}
    </span>
  );
}