
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface CreditNoteItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  total_price: number;
  product_id: string | null;
}

interface CreditNote {
  id: string;
  credit_note_number: string;
  client_id: string;
  original_invoice_id: string | null;
  type: 'facture_liee' | 'economique';
  date: string;
  reason: string | null;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: string | null;
  notes: string | null;
  organization_id: string;
  created_at: string;
  updated_at: string;
  clients?: {
    name: string;
    company: string | null;
    address: string | null;
    city: string | null;
    postal_code: string | null;
    country: string | null;
    email: string | null;
    phone: string | null;
    vat_number: string | null;
  };
  credit_note_items?: CreditNoteItem[];
}

export function useCreditNotes() {
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { organization } = useAuth();

  const fetchCreditNotes = async () => {
    if (!organization?.id) {
      process.env.NODE_ENV !== "production" && console.log('❌ useCreditNotes - Pas d\'organization ID');
      return;
    }

    try {
      setLoading(true);
      process.env.NODE_ENV !== "production" && console.log('🔍 useCreditNotes - Récupération des avoirs pour l\'organisation:', organization.id);
      
      const { data, error } = await supabase
        .from('credit_notes')
        .select(`
          *,
          clients (
            name,
            company,
            address,
            city,
            postal_code,
            country,
            email,
            phone,
            vat_number
          ),
          credit_note_items (*)
        `)
        .eq('organization_id', organization.id)
        .order('created_at', { ascending: false });

      process.env.NODE_ENV !== "production" && console.log('📋 useCreditNotes - Données récupérées:', { 
        data: data?.map(item => ({
          id: item.id,
          credit_note_number: item.credit_note_number,
          client_name: item.clients?.name,
          total_amount: item.total_amount,
          type: item.type,
          status: item.status
        })), 
        error, 
        count: data?.length 
      });

      if (error) throw error;
      setCreditNotes((data || []) as CreditNote[]);
      
      process.env.NODE_ENV !== "production" && console.log('✅ useCreditNotes - Avoirs mis à jour:', data?.length || 0, 'éléments');
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('💥 useCreditNotes - Erreur:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des avoirs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreditNotes();
  }, [organization?.id]);

  const createCreditNote = async (noteData: Omit<CreditNote, 'id' | 'organization_id' | 'created_at' | 'updated_at' | 'clients' | 'credit_note_items'>, items: Omit<CreditNoteItem, 'id'>[]) => {
    if (!organization?.id) return { error: 'Organization not found' };

    process.env.NODE_ENV !== "production" && console.log('Creating credit note with data:', noteData);
    process.env.NODE_ENV !== "production" && console.log('Organization ID:', organization.id);

    try {
      const { data: note, error: noteError } = await supabase
        .from('credit_notes')
        .insert({
          ...noteData,
          organization_id: organization.id
        })
        .select()
        .single();

      process.env.NODE_ENV !== "production" && console.log('Insert result:', { note, noteError });

      if (noteError) throw noteError;

      if (items.length > 0) {
        process.env.NODE_ENV !== "production" && console.log('Inserting items:', items);
        const { error: itemsError } = await supabase
          .from('credit_note_items')
          .insert(
            items.map(item => ({
              ...item,
              credit_note_id: note.id,
              organization_id: organization.id
            }))
          );

        process.env.NODE_ENV !== "production" && console.log('Items insert error:', itemsError);

        if (itemsError) throw itemsError;
      }
      
      await fetchCreditNotes();
      
      return { data: note, error: null };
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error creating credit note:', err);
      return { 
        data: null, 
        error: err instanceof Error ? err.message : 'Erreur lors de la création de l\'avoir' 
      };
    }
  };

  const updateCreditNoteStatus = async (creditNoteId: string, status: string) => {
    if (!organization?.id) return { error: 'Organization not found' };

    try {
      const { error } = await supabase
        .from('credit_notes')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', creditNoteId)
        .eq('organization_id', organization.id);

      if (error) throw error;
      
      await fetchCreditNotes();
      
      return { error: null };
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error updating credit note status:', err);
      return { 
        error: err instanceof Error ? err.message : 'Erreur lors de la mise à jour de l\'avoir' 
      };
    }
  };

  const updateCreditNote = async (creditNoteId: string, noteData: Partial<Omit<CreditNote, 'id' | 'organization_id' | 'created_at' | 'updated_at' | 'clients' | 'credit_note_items'>>, items?: Omit<CreditNoteItem, 'id'>[]) => {
    if (!organization?.id) return { error: 'Organization not found' };

    try {
      // Update credit note
      const { error: noteError } = await supabase
        .from('credit_notes')
        .update({ 
          ...noteData, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', creditNoteId)
        .eq('organization_id', organization.id);

      if (noteError) throw noteError;

      // Update items if provided
      if (items) {
        // Delete existing items
        const { error: deleteError } = await supabase
          .from('credit_note_items')
          .delete()
          .eq('credit_note_id', creditNoteId)
          .eq('organization_id', organization.id);

        if (deleteError) throw deleteError;

        // Insert new items
        if (items.length > 0) {
          const { error: itemsError } = await supabase
            .from('credit_note_items')
            .insert(
              items.map(item => ({
                ...item,
                credit_note_id: creditNoteId,
                organization_id: organization.id
              }))
            );

          if (itemsError) throw itemsError;
        }
      }
      
      await fetchCreditNotes();
      
      return { error: null };
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error updating credit note:', err);
      return { 
        error: err instanceof Error ? err.message : 'Erreur lors de la modification de l\'avoir' 
      };
    }
  };

  const deleteCreditNote = async (creditNoteId: string) => {
    if (!organization?.id) return { error: 'Organization not found' };

    try {
      // Delete items first (foreign key constraint)
      const { error: itemsError } = await supabase
        .from('credit_note_items')
        .delete()
        .eq('credit_note_id', creditNoteId)
        .eq('organization_id', organization.id);

      if (itemsError) throw itemsError;

      // Delete credit note
      const { error: noteError } = await supabase
        .from('credit_notes')
        .delete()
        .eq('id', creditNoteId)
        .eq('organization_id', organization.id);

      if (noteError) throw noteError;
      
      await fetchCreditNotes();
      
      return { error: null };
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error deleting credit note:', err);
      return { 
        error: err instanceof Error ? err.message : 'Erreur lors de la suppression de l\'avoir' 
      };
    }
  };

  return {
    creditNotes,
    loading,
    error,
    fetchCreditNotes,
    createCreditNote,
    updateCreditNote,
    updateCreditNoteStatus,
    deleteCreditNote
  };
}
