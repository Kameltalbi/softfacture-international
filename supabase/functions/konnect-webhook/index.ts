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
    console.log("Webhook Konnect reçu:", req.method, req.url);

    // Récupérer payment_ref depuis l'URL
    const url = new URL(req.url);
    const paymentRef = url.searchParams.get("payment_ref");

    if (!paymentRef) {
      console.error("payment_ref manquant dans le webhook");
      return new Response("payment_ref requis", { status: 400 });
    }

    console.log("Payment ref reçu:", paymentRef);

    // Utiliser le client service pour contourner RLS
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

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
    console.log("Données paiement Konnect:", JSON.stringify(paymentData, null, 2));

    // Récupérer l'enregistrement de paiement existant
    const { data: konnectPayment, error: fetchError } = await supabaseService
      .from('konnect_payments')
      .select('*, invoices(id, amount_paid, total_amount, status)')
      .eq('payment_ref', paymentRef)
      .single();

    if (fetchError || !konnectPayment) {
      console.error("Paiement non trouvé:", fetchError);
      return new Response("Paiement non trouvé", { status: 404 });
    }

    // Ajouter le log du webhook
    const webhookLog = {
      timestamp: new Date().toISOString(),
      payment_ref: paymentRef,
      status: paymentData.payment?.status,
      method: req.method,
      url: req.url
    };

    // Mettre à jour le statut du paiement
    const { error: updateError } = await supabaseService
      .from('konnect_payments')
      .update({
        status: paymentData.payment?.status || 'unknown',
        konnect_response: paymentData,
        webhook_logs: [...(konnectPayment.webhook_logs || []), webhookLog],
        updated_at: new Date().toISOString()
      })
      .eq('payment_ref', paymentRef);

    if (updateError) {
      console.error("Erreur mise à jour paiement:", updateError);
      throw new Error("Erreur mise à jour paiement");
    }

    // Si le paiement est complété, marquer la facture comme payée
    if (paymentData.payment?.status === 'completed') {
      console.log("Paiement complété, mise à jour de la facture");

      // Calculer le nouveau montant payé
      const paidAmount = (konnectPayment.amount / 1000); // Convertir millimes en dinars
      const currentPaidAmount = konnectPayment.invoices?.amount_paid || 0;
      const newPaidAmount = currentPaidAmount + paidAmount;
      const totalAmount = konnectPayment.invoices?.total_amount || 0;

      // Déterminer le nouveau statut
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

      if (invoiceUpdateError) {
        console.error("Erreur mise à jour facture:", invoiceUpdateError);
      } else {
        console.log(`Facture ${konnectPayment.invoice_id} mise à jour: ${newPaidAmount} TND payés, statut: ${newStatus}`);
      }

      // Enregistrer le paiement dans la table payments
      const { error: paymentInsertError } = await supabaseService
        .from('payments')
        .insert({
          organization_id: konnectPayment.organization_id,
          invoice_id: konnectPayment.invoice_id,
          amount: paidAmount,
          payment_method: 'carte',
          payment_date: new Date().toISOString().split('T')[0],
          reference: paymentRef,
          notes: `Paiement Konnect - Ref: ${paymentRef}`
        });

      if (paymentInsertError) {
        console.error("Erreur enregistrement paiement:", paymentInsertError);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      status: paymentData.payment?.status,
      message: "Webhook traité avec succès"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Erreur dans konnect-webhook:", error);
    return new Response(JSON.stringify({ 
      success: false,
      error: error.message 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});