import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Créer le client Supabase avec authentification utilisateur
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Vérifier l'authentification
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user } } = await supabaseClient.auth.getUser(token);
    
    if (!user) {
      throw new Error("Non autorisé");
    }

    // Récupérer les données de la requête
    const { paymentRef } = await req.json();

    if (!paymentRef) {
      throw new Error("payment_ref requis");
    }

    console.log("Vérification manuelle du paiement:", paymentRef);

    // Récupérer l'organisation de l'utilisateur
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('organization_id')
      .eq('user_id', user.id)
      .single();

    if (!profile?.organization_id) {
      throw new Error("Organisation non trouvée");
    }

    // Vérifier que le paiement appartient à l'organisation
    const { data: konnectPayment } = await supabaseClient
      .from('konnect_payments')
      .select('*')
      .eq('payment_ref', paymentRef)
      .eq('organization_id', profile.organization_id)
      .single();

    if (!konnectPayment) {
      throw new Error("Paiement non trouvé");
    }

    // Récupérer les détails du paiement depuis l'API Konnect
    const konnectResponse = await fetch(`https://api.preprod.konnect.network/api/v2/payments/${paymentRef}`, {
      method: "GET",
      headers: {
        "x-api-key": Deno.env.get("KONNECT_API_KEY") || ""
      }
    });

    if (!konnectResponse.ok) {
      const errorText = await konnectResponse.text();
      console.error("Erreur récupération statut Konnect:", errorText);
      throw new Error(`Erreur API Konnect: ${konnectResponse.status}`);
    }

    const paymentData = await konnectResponse.json();
    console.log("Statut paiement actuel:", paymentData.payment?.status);

    // Utiliser le client service pour mettre à jour
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Mettre à jour le statut si différent
    if (paymentData.payment?.status !== konnectPayment.status) {
      const { error: updateError } = await supabaseService
        .from('konnect_payments')
        .update({
          status: paymentData.payment?.status || 'unknown',
          konnect_response: paymentData,
          updated_at: new Date().toISOString()
        })
        .eq('payment_ref', paymentRef);

      if (updateError) {
        console.error("Erreur mise à jour paiement:", updateError);
        throw new Error("Erreur mise à jour paiement");
      }

      // Si le paiement est maintenant complété, traiter la facture
      if (paymentData.payment?.status === 'completed' && konnectPayment.status !== 'completed') {
        console.log("Nouveau paiement complété détecté");

        // Récupérer les détails de la facture
        const { data: invoice } = await supabaseService
          .from('invoices')
          .select('*')
          .eq('id', konnectPayment.invoice_id)
          .single();

        if (invoice) {
          const paidAmount = (konnectPayment.amount / 1000); // Convertir millimes en dinars
          const currentPaidAmount = invoice.amount_paid || 0;
          const newPaidAmount = currentPaidAmount + paidAmount;
          const totalAmount = invoice.total_amount || 0;

          let newStatus = 'partially_paid';
          if (newPaidAmount >= totalAmount) {
            newStatus = 'paid';
          }

          // Mettre à jour la facture
          const { error: invoiceUpdateError } = await supabaseService
            .from('invoices')
            .update({
              amount_paid: newPaidAmount,
              status: newStatus,
              updated_at: new Date().toISOString()
            })
            .eq('id', konnectPayment.invoice_id);

          if (!invoiceUpdateError) {
            // Enregistrer le paiement dans la table payments
            await supabaseService
              .from('payments')
              .insert({
                organization_id: profile.organization_id,
                invoice_id: konnectPayment.invoice_id,
                amount: paidAmount,
                payment_method: 'carte',
                payment_date: new Date().toISOString().split('T')[0],
                reference: paymentRef,
                notes: `Paiement Konnect vérifié manuellement - Ref: ${paymentRef}`
              });
          }
        }
      }
    }

    return new Response(JSON.stringify({
      success: true,
      status: paymentData.payment?.status,
      payment: paymentData.payment,
      message: "Statut vérifié avec succès"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Erreur dans konnect-check-payment:", error);
    return new Response(JSON.stringify({ 
      success: false,
      error: error.message 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});