import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';


export function useInvoicesActions() {
  const { organization } = useAuth();
  const { toast } = useToast();

  // process.env.NODE_ENV !== "production" && console.log('🔧 useInvoicesActions - Début du hook'); // 🧹 Removed in production
  const queryClient = useQueryClient();

  const handleSaveInvoice = async (invoiceData: any, editingInvoice?: any) => {
    try {
      process.env.NODE_ENV !== "production" && console.log('🔍 handleSaveInvoice - Données reçues:', {
        invoiceData,
        editingInvoice,
        organizationId: organization?.id
      });

      if (!organization?.id) {
        toast({
          title: "Erreur",
          description: "Organisation non trouvée",
          variant: "destructive"
        });
        return;
      }

      if (editingInvoice) {
        // Vérifier si la facture peut être modifiée
        if (editingInvoice.status === 'sent' || editingInvoice.status === 'paid' || editingInvoice.status === 'envoyee' || editingInvoice.status === 'payee' || editingInvoice.status === 'cancelled') {
          const statusText = editingInvoice.status === 'sent' || editingInvoice.status === 'envoyee' ? 'envoyée' : 
                            editingInvoice.status === 'paid' || editingInvoice.status === 'payee' ? 'payée' : 'annulée';
          toast({
            title: "Erreur",
            description: `Une facture ${statusText} ne peut pas être modifiée`,
            variant: "destructive"
          });
          return;
        }

        // Mise à jour d'une facture existante
        const updateData: any = {
          due_date: invoiceData.dueDate,
          client_id: invoiceData.client?.id,
          subject: invoiceData.subject,
          subtotal: invoiceData.totals.subtotalHT,
          tax_amount: invoiceData.totals.totalVAT,
          total_amount: invoiceData.totals.totalTTC,
          notes: invoiceData.notes,
          use_vat: invoiceData.invoiceSettings?.useVat,
          custom_taxes_used: invoiceData.invoiceSettings?.customTaxesUsed || [],
          has_advance: invoiceData.invoiceSettings?.hasAdvance,
          advance_amount: invoiceData.invoiceSettings?.advanceAmount || 0,
          currency_id: invoiceData.currencyId || null,
          sales_channel: invoiceData.invoiceSettings?.salesChannel || 'local',
          updated_at: new Date().toISOString()
        };

        // 🔧 MODIFICATION: Permettre la modification de la date pour les factures non payées
        // Seul le numéro reste protégé pour maintenir la séquence
        if (editingInvoice.status === 'non payee' || editingInvoice.status === 'unpaid') {
          updateData.date = invoiceData.date; // Permettre la modification de la date
        }

        const { error: updateError } = await supabase
          .from('invoices')
          .update(updateData)
          .eq('id', editingInvoice.id);

        if (updateError) throw updateError;

        // Supprimer les anciens éléments et en créer de nouveaux
        await supabase.from('invoice_items').delete().eq('invoice_id', editingInvoice.id);
        
        if (invoiceData.items && invoiceData.items.length > 0) {
          const newItems = invoiceData.items.map((item: any) => ({
            invoice_id: editingInvoice.id,
            organization_id: organization.id,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            tax_rate: item.vatRate,
            discount: item.discount || 0,
            discount_type: item.discountType || 'percentage',
            total_price: item.total,
            product_id: item.productId || null
          }));

          const { error: itemsError } = await supabase.from('invoice_items').insert(newItems);
          if (itemsError) throw itemsError;
        }

        toast({
          title: "Succès",
          description: "La facture a été mise à jour avec succès",
        });
      } else {
        // Création d'une nouvelle facture
        process.env.NODE_ENV !== "production" && console.log('🔧 BEFORE creating invoicePayload, invoiceData received:', JSON.stringify(invoiceData, null, 2));
        
        // ✅ Vérifier si des statuts incorrects sont présents dans les données reçues
        if (invoiceData.statut && invoiceData.statut !== 'unpaid') {
          process.env.NODE_ENV !== "production" && console.warn('⚠️ ATTENTION: statut incorrect détecté dans invoiceData:', invoiceData.statut);
        }
        if (invoiceData.status && !['unpaid', 'sent', 'paid', 'cancelled'].includes(invoiceData.status)) {
          process.env.NODE_ENV !== "production" && console.warn('⚠️ ATTENTION: status incorrect détecté dans invoiceData:', invoiceData.status);
        }
        
        const invoicePayload = {
          // ✅ Préserver le numéro et la date saisis par l'utilisateur
          invoice_number: null, // Le trigger générera toujours le numéro automatiquement
          date: invoiceData.date, // ✅ PRÉSERVER la date saisie par l'utilisateur
          due_date: invoiceData.dueDate,
          client_id: invoiceData.client?.id,
          organization_id: organization.id,
          subject: invoiceData.subject,
          // ✅ Utiliser la colonne 'status' (text) 
          status: 'unpaid',
          subtotal: invoiceData.totals.subtotalHT,
          tax_amount: invoiceData.totals.totalVAT,
          total_amount: invoiceData.totals.totalTTC,
          notes: invoiceData.notes,
          use_vat: invoiceData.invoiceSettings?.useVat,
          custom_taxes_used: invoiceData.invoiceSettings?.customTaxesUsed || [],
          has_advance: invoiceData.invoiceSettings?.hasAdvance,
          advance_amount: invoiceData.invoiceSettings?.advanceAmount || 0,
          currency_id: invoiceData.currencyId || null,
          sales_channel: invoiceData.invoiceSettings?.salesChannel || 'local'
        };

        process.env.NODE_ENV !== "production" && console.log('🔍 Payload pour créer la facture:', JSON.stringify(invoicePayload, null, 2));
        process.env.NODE_ENV !== "production" && console.log('🔧 Vérification du statut avant insert:', invoicePayload.status);
        process.env.NODE_ENV !== "production" && console.log('🔧 Type du statut:', typeof invoicePayload.status);
        process.env.NODE_ENV !== "production" && console.log('🔧 JSON.stringify du payload complet:', JSON.stringify(invoicePayload));

        const { data: newInvoice, error: invoiceError } = await supabase
          .from('invoices')
          .insert(invoicePayload)
          .select()
          .single();

        if (invoiceError) {
          process.env.NODE_ENV !== "production" && console.error('❌ Erreur lors de la création de la facture:', invoiceError);
          throw invoiceError;
        }

        // Créer les éléments de facture
        if (invoiceData.items && invoiceData.items.length > 0) {
          const newItems = invoiceData.items.map((item: any) => ({
            invoice_id: newInvoice.id,
            organization_id: organization.id,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            tax_rate: item.vatRate,
            discount: item.discount || 0,
            discount_type: item.discountType || 'percentage',
            total_price: item.total,
            product_id: item.productId || null
          }));

          const { error: itemsError } = await supabase.from('invoice_items').insert(newItems);
          if (itemsError) throw itemsError;
        }

        // Track invoice creation
        // trackInvoiceCreated(newInvoice.invoice_number, newInvoice.total_amount, organization?.id);

        toast({
          title: "Succès",
          description: "La facture a été créée avec succès",
        });
      }

      // Rafraîchir la liste des factures
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('❌ Erreur complète lors de la sauvegarde:', error);
      process.env.NODE_ENV !== "production" && console.error('❌ Détails de l\'erreur:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      toast({
        title: "Erreur",
        description: `Erreur lors de la sauvegarde: ${error.message || 'Erreur inconnue'}`,
        variant: "destructive"
      });
    }
  };

  const handleDuplicateInvoice = async (invoice: any) => {
    try {
      // ✅ Créer une copie avec nouveau numéro
      const { data: newInvoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          invoice_number: null, // Le trigger génère le numéro
          client_id: invoice.client_id,
          organization_id: organization.id,
          date: new Date().toISOString().split('T')[0], // Date d'aujourd'hui
          due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'unpaid', // Toujours non payée lors de la duplication
          subtotal: invoice.subtotal,
          tax_amount: invoice.tax_amount,
          total_amount: invoice.total_amount,
          notes: invoice.notes,
          sales_channel: invoice.sales_channel || 'local'
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Dupliquer les éléments de facture
      if (invoice.invoice_items && invoice.invoice_items.length > 0) {
        const newItems = invoice.invoice_items.map((item: any) => ({
          invoice_id: newInvoice.id,
          organization_id: organization.id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          tax_rate: item.tax_rate,
          discount: item.discount || 0,
          discount_type: item.discount_type || 'percentage',
          total_price: item.total_price,
          product_id: item.product_id
        }));

        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(newItems);

        if (itemsError) throw itemsError;
      }

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({
        title: "Succès",
        description: `La facture ${invoice.invoice_number} a été dupliquée`,
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la duplication:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la duplication de la facture",
        variant: "destructive"
      });
    }
  };

  const handleDeleteInvoice = async (invoice: any) => {
    try {
      // Supprimer d'abord les éléments de facture
      const { error: itemsError } = await supabase
        .from('invoice_items')
        .delete()
        .eq('invoice_id', invoice.id);

      if (itemsError) throw itemsError;

      // Supprimer la facture
      const { error: invoiceError } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoice.id);

      if (invoiceError) throw invoiceError;

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({
        title: "Succès",
        description: `La facture ${invoice.invoice_number} a été supprimée`,
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la suppression:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la suppression de la facture",
        variant: "destructive"
      });
    }
  };

  const handleChangeInvoiceStatus = async (invoice: any, newStatus: 'sent' | 'paid' | 'cancelled' | 'unpaid') => {
    try {
      // Si on marque comme payée, créer un enregistrement de paiement au lieu de changer directement le statut
      if (newStatus === 'paid') {
        const remainingAmount = invoice.total_amount - (invoice.amount_paid || 0);
        
        // Créer l'enregistrement de paiement
        const { error: paymentError } = await supabase
          .from('payments')
          .insert({
            invoice_id: invoice.id,
            organization_id: invoice.organization_id,
            amount: remainingAmount,
            payment_method: 'especes',
            payment_date: new Date().toISOString().split('T')[0],
            notes: 'Paiement marqué manuellement'
          });

        if (paymentError) throw paymentError;

        // Le trigger se chargera de mettre à jour le statut automatiquement
        toast({
          title: "Succès",
          description: `La facture ${invoice.invoice_number} a été marquée comme payée`,
        });
      } else {
        // Pour les autres statuts, mise à jour directe
        const { error } = await supabase
          .from('invoices')
          .update({ 
            status: newStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', invoice.id);

        if (error) throw error;

        const statusLabels = {
          sent: 'envoyée',
          cancelled: 'annulée',
          unpaid: 'non payée'
        };

        toast({
          title: "Succès",
          description: `La facture ${invoice.invoice_number} a été marquée comme ${statusLabels[newStatus]}`,
        });
      }

      // 🔄 Automatiser la mise à jour du stock quand la facture est envoyée ou payée
      if (newStatus === 'sent' || newStatus === 'paid') {
        try {
          // Récupérer l'organization_id depuis le profil utilisateur
          const { data: profile } = await supabase
            .from('profiles')
            .select('organization_id')
            .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
            .single();

          if (!profile?.organization_id) {
            throw new Error('Organization ID not found');
          }

          // Récupérer les items de la facture pour vérifier le stock manuellement
          const { data: invoiceItems, error: itemsError } = await supabase
            .from('invoice_items')
            .select(`
              quantity,
              description,
              product_id,
              products!inner(
                name,
                track_stock,
                stock_quantity
              )
            `)
            .eq('invoice_id', invoice.id);

          if (itemsError) throw itemsError;

          // Vérifier le stock pour chaque produit
          const insufficientItems: string[] = [];
          
          for (const item of invoiceItems || []) {
            const product = item.products;
            if (product && product.track_stock) {
              const currentStock = product.stock_quantity || 0;
              const neededStock = item.quantity;
              const newStock = currentStock - neededStock;
              
              if (newStock < 0) {
                insufficientItems.push(
                  `${Math.abs(newStock)} unité(s) de "${product.name}" (disponible: ${currentStock}, demandé: ${neededStock})`
                );
              }
            }
          }
          
          if (insufficientItems.length > 0) {
            const errorMessage = `Stock insuffisant pour marquer cette facture comme ${newStatus === 'paid' ? 'payée' : 'envoyée'}. Il manque :\n- ${insufficientItems.join('\n- ')}\nVeuillez alimenter votre stock avant de continuer.`;
            throw new Error(errorMessage);
          }
          
          // Si tout va bien, mettre à jour le stock
          for (const item of invoiceItems || []) {
            const product = item.products;
            if (product && product.track_stock) {
              const currentStock = product.stock_quantity || 0;
              const newStock = currentStock - item.quantity;
              
              // Mettre à jour le stock du produit
              await supabase
                .from('products')
                .update({ stock_quantity: newStock })
                .eq('id', item.product_id);
              
              // Créer un mouvement de stock
              await supabase
                .from('stock_movements')
                .insert({
                  organization_id: profile.organization_id,
                  product_id: item.product_id,
                  movement_type: 'out',
                  quantity: item.quantity,
                  reference_type: 'invoice',
                  reference_id: invoice.id,
                  reason: 'Vente facturée',
                  notes: `Facture ${invoice.invoice_number} - ${item.description}`,
                  created_by: (await supabase.auth.getUser()).data.user?.id
                });
            }
          }
          
        } catch (stockError: any) {
          throw new Error(stockError.message || `Stock insuffisant. Veuillez alimenter votre stock avant de marquer cette facture comme ${newStatus === 'paid' ? 'payée' : 'envoyée'}. Vous pouvez aller dans la section Stock pour ajouter les quantités nécessaires.`);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors du changement de statut:', error);
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du changement de statut de la facture",
        variant: "destructive"
      });
    }
  };

  const handleReactivateInvoice = async (invoice: any) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          status: 'unpaid',
          est_annulee: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', invoice.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({
        title: "Succès",
        description: `La facture ${invoice.invoice_number} a été réactivée avec succès`,
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la réactivation:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la réactivation de la facture",
        variant: "destructive"
      });
    }
  };

  const handleSignInvoice = async (invoice: any) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          is_signed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', invoice.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({
        title: "Succès",
        description: `La facture ${invoice.invoice_number} a été signée`,
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la signature:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la signature de la facture",
        variant: "destructive"
      });
    }
  };

  const handlePaymentRecorded = async (paymentData: any) => {
    try {
      // Récupérer la facture actuelle pour connaître son montant total
      const { data: currentInvoice, error: fetchError } = await supabase
        .from('invoices')
        .select('total_amount, amount_paid')
        .eq('id', paymentData.invoiceId)
        .single();

      if (fetchError) throw fetchError;

      // Calculer le nouveau montant payé
      const newAmountPaid = (currentInvoice.amount_paid || 0) + paymentData.amount;
      
      // Déterminer le nouveau statut
      let newStatus = 'partially_paid';
      if (newAmountPaid >= currentInvoice.total_amount) {
        newStatus = 'paid';
      }

      const { error } = await supabase
        .from('invoices')
        .update({ 
          amount_paid: newAmountPaid,
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentData.invoiceId);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({
        title: "Succès",
        description: newStatus === 'paid' ? "Le paiement a été enregistré - Facture marquée comme payée" : "Le paiement partiel a été enregistré",
      });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de l\'enregistrement du paiement:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de l'enregistrement du paiement",
        variant: "destructive"
      });
    }
  };

  const handleEmailSent = (emailData: any) => {
    toast({
      title: "Email envoyé",
      description: `La facture a été envoyée à ${emailData.to}`,
    });
  };

  return {
    handleSaveInvoice,
    handleDuplicateInvoice,
    handleDeleteInvoice,
    handleChangeInvoiceStatus,
    handleSignInvoice,
    handlePaymentRecorded,
    handleEmailSent
  };
}