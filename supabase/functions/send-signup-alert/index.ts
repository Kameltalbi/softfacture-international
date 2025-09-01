import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { organization, user } = await req.json()

    if (!organization || !user) {
      throw new Error('Missing required data: organization and user')
    }

    // Configuration Resend
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is required')
    }

    // 1. Email d'alerte pour votre équipe
    const alertEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: Deno.env.get('FROM_EMAIL') || 'noreply@softfacture.tn',
        to: Deno.env.get('ALERT_EMAIL') || 'kameltalbi@gmail.com',
        subject: `🚀 Nouvelle inscription SoftFacture - ${organization.name}`,
        html: `
          <h2>🎉 Nouvelle inscription détectée !</h2>
          
          <h3>🏢 Organisation :</h3>
          <ul>
            <li><strong>Nom :</strong> ${organization.name}</li>
            <li><strong>Email :</strong> ${organization.email}</li>
            <li><strong>Téléphone :</strong> ${organization.phone || 'Non renseigné'}</li>
            <li><strong>Plan :</strong> ${organization.plan || 'Essai gratuit'}</li>
            <li><strong>Date d'inscription :</strong> ${new Date().toLocaleString('fr-FR')}</li>
          </ul>
          
          <h3>👤 Utilisateur :</h3>
          <ul>
            <li><strong>Email :</strong> ${user.email}</li>
            <li><strong>Nom :</strong> ${user.user_metadata?.full_name || 'Non renseigné'}</li>
          </ul>
          
          <hr>
          <p><em>Notification automatique - SoftFacture</em></p>
        `,
      }),
    })

    if (!alertEmailResponse.ok) {
      const errorText = await alertEmailResponse.text()
      throw new Error(`Erreur envoi alerte équipe: ${alertEmailResponse.status} - ${errorText}`)
    }

    // 2. Email de bienvenue pour le nouveau client
    const welcomeEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: Deno.env.get('FROM_EMAIL') || 'noreply@softfacture.tn',
        to: user.email,
        subject: `🎉 Bienvenue sur SoftFacture, ${organization.name} !`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #6A9C89 0%, #5A8A75 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="margin: 0; font-size: 28px;">🎉 Bienvenue sur SoftFacture !</h1>
              <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Votre solution de facturation professionnelle</p>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa; border-radius: 0 0 10px 10px;">
              <h2 style="color: #2c3e50; margin-top: 0;">Bonjour ${organization.name} !</h2>
              
              <p style="color: #555; line-height: 1.6;">
                Nous sommes ravis de vous accueillir sur SoftFacture ! Votre compte a été créé avec succès et vous pouvez dès maintenant commencer à facturer vos clients.
              </p>
              
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6A9C89;">
                <h3 style="color: #6A9C89; margin-top: 0;">🚀 Prochaines étapes :</h3>
                <ol style="color: #555; line-height: 1.8;">
                  <li><strong>Complétez votre profil</strong> avec vos informations d'entreprise</li>
                  <li><strong>Ajoutez vos premiers clients</strong> dans la section Clients</li>
                  <li><strong>Créez vos produits/services</strong> dans la section Produits</li>
                  <li><strong>Générez votre première facture</strong> en quelques clics</li>
                </ol>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${Deno.env.get('APP_URL') || 'https://softfacture.tn'}/dashboard" 
                   style="background: #6A9C89; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">
                  🚀 Accéder à mon tableau de bord
                </a>
              </div>
              
              <div style="background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h4 style="color: #2c5aa0; margin-top: 0;">💡 Besoin d'aide ?</h4>
                <p style="color: #555; margin: 0;">
                  Notre équipe est là pour vous accompagner ! N'hésitez pas à nous contacter si vous avez des questions.
                </p>
              </div>
              
              <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
              
              <p style="color: #777; font-size: 14px; text-align: center;">
                <em>Merci de faire confiance à SoftFacture pour votre facturation !</em><br>
                <strong>L'équipe SoftFacture</strong>
              </p>
            </div>
          </div>
        `,
      }),
    })

    if (!welcomeEmailResponse.ok) {
      const errorText = await welcomeEmailResponse.text()
      throw new Error(`Erreur envoi email de bienvenue: ${welcomeEmailResponse.status} - ${errorText}`)
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Alertes envoyées avec succès',
        organization: organization.name,
        user: user.email
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Erreur lors de l\'envoi des alertes:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})
