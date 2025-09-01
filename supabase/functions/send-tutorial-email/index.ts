import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { Resend } from "npm:resend@2.0.0";
import React from 'npm:react@18.3.1';
import { renderAsync } from 'npm:@react-email/components@0.0.22';
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
  Button,
} from 'npm:@react-email/components@0.0.22';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Tutorial Email Template Function
const createTutorialEmail = (firstName: string) => {
  const main = {
    backgroundColor: '#ffffff',
    fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
  };

  const container = {
    margin: '0 auto',
    padding: '20px 0 48px',
    maxWidth: '560px',
  };

  const h1 = {
    color: '#333',
    fontSize: '24px',
    fontWeight: 'bold',
    margin: '40px 0',
    padding: '0',
  };

  const text = {
    color: '#333',
    fontSize: '16px',
    margin: '24px 0',
    lineHeight: '1.5',
  };

  const list = {
    color: '#333',
    fontSize: '16px',
    margin: '24px 0',
    lineHeight: '1.8',
    paddingLeft: '20px',
  };

  const button = {
    backgroundColor: '#10B981',
    color: '#ffffff',
    fontSize: '16px',
    textDecoration: 'none',
    textAlign: 'center' as const,
    display: 'block',
    padding: '12px 20px',
    borderRadius: '8px',
    margin: '24px 0',
  };

  const link = {
    color: '#3B82F6',
    textDecoration: 'underline',
  };

  const footer = {
    color: '#8898aa',
    fontSize: '12px',
    margin: '24px 0',
  };

  return React.createElement(Html, null,
    React.createElement(Head),
    React.createElement(Preview, null, 'Créez votre première facture en 2 minutes'),
    React.createElement(Body, { style: main },
      React.createElement(Container, { style: container },
        React.createElement(Heading, { style: h1 }, 'Créez votre première facture en 2 minutes'),
        React.createElement(Text, { style: text }, `Bonjour ${firstName},`),
        React.createElement(Text, { style: text }, 
          'Maintenant que vous êtes inscrit sur SoftFacture, il est temps de passer à l\'action ! Créer votre première facture n\'a jamais été aussi simple.'
        ),
        React.createElement(Text, { style: text }, React.createElement('strong', null, 'Voici ce que vous pouvez faire en quelques clics :')),
        React.createElement(Text, { style: list, dangerouslySetInnerHTML: { 
          __html: '• Ajouter vos informations d\'entreprise<br/>• Créer un client<br/>• Générer une facture professionnelle<br/>• L\'envoyer par email automatiquement'
        }}),
        React.createElement(Text, { style: text }, 
          'Le processus est intuitif et guidé. En moins de 2 minutes, vous aurez votre première facture prête !'
        ),
        React.createElement(Button, { style: button, href: 'https://softfacture.com/connexion' },
          'Créer ma première facture'
        ),
        React.createElement(Text, { style: text },
          React.createElement('strong', null, 'Astuce :'),
          ' Utilisez nos modèles pré-conçus pour gagner encore plus de temps. Ils sont conformes aux normes comptables françaises.'
        ),
        React.createElement(Text, { style: text }, 
          'Besoin d\'aide ? Notre équipe de support est là pour vous accompagner !'
        ),
        React.createElement(Text, { style: footer },
          'L\'équipe SoftFacture',
          React.createElement('br'),
          React.createElement(Link, { href: 'https://softfacture.com', style: link }, 'softfacture.com')
        )
      )
    )
  );
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get users who signed up 2 days ago and haven't received tutorial email
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select(`
        user_id,
        first_name,
        email,
        organization_id,
        created_at
      `)
      .gte('created_at', twoDaysAgo.toISOString())
      .lt('created_at', new Date(twoDaysAgo.getTime() + 24 * 60 * 60 * 1000).toISOString());

    if (usersError) {
      console.error('Error fetching users:', usersError);
      return new Response(
        JSON.stringify({ error: usersError.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!users || users.length === 0) {
      console.log('No users found for tutorial email');
      return new Response(
        JSON.stringify({ message: 'No users found' }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    let sentCount = 0;
    let errorCount = 0;

    for (const user of users) {
      try {
        // Check if tutorial email already sent
        const { data: existingLog } = await supabase
          .from('email_log')
          .select('id')
          .eq('user_id', user.user_id)
          .eq('template', 'tutorial')
          .single();

        if (existingLog) {
          console.log('Tutorial email already sent for user:', user.user_id);
          continue;
        }

        // Generate email HTML
        const emailHtml = await renderAsync(createTutorialEmail(user.first_name || 'Cher utilisateur'));

        const subject = 'Créez votre première facture en 2 minutes';

        // Send email
        const { data, error } = await resend.emails.send({
          from: 'SoftFacture <onboarding@resend.dev>',
          to: [user.email],
          subject: subject,
          html: emailHtml,
        });

        if (error) {
          console.error('Error sending tutorial email to:', user.email, error);
          errorCount++;
          
          // Log failed attempt
          await supabase.from('email_log').insert({
            user_id: user.user_id,
            organization_id: user.organization_id,
            template: 'tutorial',
            email_address: user.email,
            subject: subject,
            status: 'failed',
            error_message: error.message,
          });
        } else {
          // Log successful send
          await supabase.from('email_log').insert({
            user_id: user.user_id,
            organization_id: user.organization_id,
            template: 'tutorial',
            email_address: user.email,
            subject: subject,
            status: 'sent',
          });

          sentCount++;
          console.log('Tutorial email sent successfully to:', user.email);
        }

      } catch (userError: any) {
        console.error('Error processing user:', user.user_id, userError);
        errorCount++;
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        sentCount, 
        errorCount,
        totalProcessed: users.length 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error: any) {
    console.error('Error in send-tutorial-email function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
};

serve(handler);