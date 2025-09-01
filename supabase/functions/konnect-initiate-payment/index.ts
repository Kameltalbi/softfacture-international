import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PaymentRequest {
  invoiceId: string;
  amount: number; // en dinars tunisiens
  clientEmail: string;
  clientPhone: string;
  clientName: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("=== DEBUT INITIATION PAIEMENT KONNECT ===");
    
    // Créer le client Supabase avec authentification utilisateur
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Récupérer les données de la requête
    const requestBody = await req.json();
    console.log("Données reçues:", requestBody);
    
    const { invoiceId, amount, clientEmail, clientPhone, clientName }: PaymentRequest = requestBody;

    // Konnect est uniquement pour les paiements d'abonnement SoftFacture
    // Tous les paiements via cette fonction sont des abonnements
    let user = null;
    let organizationId = null;

    // MULTI-TENANT: Chaque abonné doit avoir sa propre organisation
    // L'authentification est OBLIGATOIRE pour les abonnements
    const authHeader = req.headers.get("Authorization");
    console.log("Authorization header présent:", !!authHeader);
    
    if (!authHeader) {
      throw new Error("Authentification requise pour les abonnements");
    }
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabaseClient.auth.getUser(token);
    
    console.log("Utilisateur authentifié:", !!userData, "Erreur auth:", authError);
    
    if (!userData?.user) {
      throw new Error("Utilisateur non authentifié");
    }
    
    user = userData;

    console.log(`Initiation paiement Konnect pour abonnement ${invoiceId}, montant: ${amount} TND`);

    // Utiliser le client service pour les opérations de base de données
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // OBLIGATOIRE: Récupérer l'organisation de l'utilisateur
    const { data: profile, error: profileError } = await supabaseService
      .from('profiles')
      .select('organization_id')
      .eq('user_id', user.user.id)
      .single();

    console.log("User ID recherché:", user.user.id);
    console.log("Profil trouvé:", !!profile, "Erreur profil:", profileError);
    console.log("Organization ID du profil:", profile?.organization_id);

    if (!profile?.organization_id) {
      throw new Error("Aucune organisation trouvée pour cet utilisateur. Veuillez créer votre organisation d'abord.");
    }
    
    organizationId = profile.organization_id;

    // Vérifier que l'organisation existe et est active
    const { data: organization, error: orgError } = await supabaseService
      .from('organizations')
      .select('id, name, status')
      .eq('id', organizationId)
      .single();
    
    if (!organization) {
      throw new Error("Organisation introuvable");
    }
    
    if (organization.status !== 'active') {
      throw new Error("L'organisation doit être active pour procéder au paiement");
    }
    
    console.log("Organisation validée:", organization.name, "ID:", organizationId);

    // Convertir le montant en millimes (1 TND = 1000 millimes)
    const amountInMillimes = Math.round(amount * 1000);

    // Vérifier les variables d'environnement Konnect
    const konnectApiKey = Deno.env.get("KONNECT_API_KEY");
    const konnectWalletId = Deno.env.get("KONNECT_RECEIVER_WALLET_ID");
    const konnectApiUrl = Deno.env.get("KONNECT_API_URL") || "https://api.preprod.konnect.network";
    
    console.log("=== CONFIGURATION KONNECT ===");
    console.log("Clé API présente:", !!konnectApiKey);
    console.log("Wallet ID présent:", !!konnectWalletId);
    console.log("API URL:", konnectApiUrl);
    console.log("Début de la clé API:", konnectApiKey ? konnectApiKey.substring(0, 10) + "..." : "AUCUNE");
    
    if (!konnectApiKey) {
      throw new Error("KONNECT_API_KEY manquante dans les variables d'environnement");
    }
    
    if (!konnectWalletId) {
      throw new Error("KONNECT_RECEIVER_WALLET_ID manquante dans les variables d'environnement");
    }

    // Préparer la requête pour l'API Konnect selon la documentation
    const konnectPayload = {
      receiverWalletId: konnectWalletId,
      amount: amountInMillimes,
      token: "TND",
      type: "immediate",
      description: `Paiement pour ${invoiceId}`,
      acceptedPaymentMethods: ["bank_card", "wallet", "e-DINAR"],
      lifespan: 30,
      checkoutForm: true,
      addPaymentFeesToAmount: false,
      firstName: clientName.split(' ')[0] || clientName,
      lastName: clientName.split(' ').slice(1).join(' ') || '',
      phoneNumber: clientPhone,
      email: clientEmail,
      orderId: invoiceId,
      webhook: `${Deno.env.get("SUPABASE_URL")}/functions/v1/konnect-webhook?payment_ref={{payment_ref}}`,
      theme: "light"
    };

    console.log("Payload Konnect:", JSON.stringify(konnectPayload, null, 2));

    // Appeler l'API Konnect pour initier le paiement
    const konnectResponse = await fetch(`${konnectApiUrl}/api/v2/payments/init-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": konnectApiKey
      },
      body: JSON.stringify(konnectPayload)
    });

    if (!konnectResponse.ok) {
      const errorText = await konnectResponse.text();
      console.error("Erreur API Konnect:", errorText);
      throw new Error(`Erreur API Konnect: ${konnectResponse.status} - ${errorText}`);
    }

    const konnectData = await konnectResponse.json();
    console.log("Réponse Konnect:", JSON.stringify(konnectData, null, 2));

    // Enregistrer le paiement dans la base de données
    const paymentData = {
      organization_id: organizationId,
      invoice_id: null, // Toujours null pour les abonnements
      payment_ref: konnectData.paymentRef,
      amount: amountInMillimes,
      status: 'pending',
      pay_url: konnectData.payUrl,
      client_email: clientEmail,
      client_phone: clientPhone,
      client_name: clientName,
      konnect_response: konnectData
    };

    console.log("=== DONNÉES À INSÉRER ===");
    console.log("Payment data:", JSON.stringify(paymentData, null, 2));

    const { data: konnectPayment, error: insertError } = await supabaseService
      .from('konnect_payments')
      .insert(paymentData)
      .select()
      .single();

    if (insertError) {
      console.error("=== ERREUR INSERTION DÉTAILLÉE ===", {
        code: insertError.code,
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
        fullError: insertError
      });
      throw new Error(`Erreur lors de l'enregistrement du paiement: ${insertError.message}`);
    }

    console.log("Paiement Konnect créé:", konnectPayment.id);

    return new Response(JSON.stringify({
      success: true,
      paymentRef: konnectData.paymentRef,
      payUrl: konnectData.payUrl,
      message: "Paiement initié avec succès"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("=== ERREUR COMPLETE ===");
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);
    console.error("Type:", typeof error);
    console.error("Error object:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    
    return new Response(JSON.stringify({ 
      success: false,
      error: error.message,
      details: error.stack
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});