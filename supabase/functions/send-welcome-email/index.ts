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

// Welcome Email Template Function
const createWelcomeEmail = (firstName: string) => {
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
    backgroundColor: '#3B82F6',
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
    React.createElement(Preview, null, 'Bienvenue sur SoftFacture'),
    React.createElement(Body, { style: main },
      React.createElement(Container, { style: container },
        React.createElement(Heading, { style: h1 }, 'Bienvenue sur SoftFacture !'),
        React.createElement(Text, { style: text }, `Bonjour ${firstName},`),
        React.createElement(Text, { style: text }, 
          'Merci de nous avoir fait confiance pour votre facturation ! Vous venez de rejoindre des milliers d\'entrepreneurs qui simplifient leur gestion administrative avec SoftFacture.'
        ),
        React.createElement(Text, { style: text }, 
          'Pour bien commencer, nous vous avons préparé une documentation complète qui vous guidera pas à pas :'
        ),
        React.createElement(Button, { style: button, href: 'https://softfacture.com/documentation' },
          'Consulter la documentation'
        ),
        React.createElement(Text, { style: text }, 'Vous y trouverez :'),
        React.createElement(Text, { style: list, dangerouslySetInnerHTML: { 
          __html: '• Comment créer votre première facture<br/>• Personnaliser vos documents<br/>• Gérer vos clients et produits<br/>• Optimiser votre workflow'
        }}),
        React.createElement(Text, { style: text }, 
          'Notre équipe reste à votre disposition pour toute question. N\'hésitez pas à nous contacter !'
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

    const { userId, userEmail, firstName, organizationId } = await req.json();

    console.log('Processing welcome email for:', { userId, userEmail, firstName });

    // Check if welcome email already sent
    const { data: existingLog } = await supabase
      .from('email_log')
      .select('id')
      .eq('user_id', userId)
      .eq('template', 'welcome')
      .single();

    if (existingLog) {
      console.log('Welcome email already sent for user:', userId);
      return new Response(
        JSON.stringify({ message: 'Email already sent' }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Generate email HTML
    const emailHtml = await renderAsync(createWelcomeEmail(firstName || 'Cher utilisateur'));

    const subject = 'Bienvenue sur SoftFacture';

    // Send email
    const { data, error } = await resend.emails.send({
      from: 'SoftFacture <onboarding@resend.dev>',
      to: [userEmail],
      subject: subject,
      html: emailHtml,
    });

    if (error) {
      console.error('Error sending email:', error);
      
      // Log failed attempt
      await supabase.from('email_log').insert({
        user_id: userId,
        organization_id: organizationId,
        template: 'welcome',
        email_address: userEmail,
        subject: subject,
        status: 'failed',
        error_message: error.message,
      });

      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Log successful send
    await supabase.from('email_log').insert({
      user_id: userId,
      organization_id: organizationId,
      template: 'welcome',
      email_address: userEmail,
      subject: subject,
      status: 'sent',
    });

    console.log('Welcome email sent successfully:', data);

    return new Response(
      JSON.stringify({ success: true, messageId: data.id }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error: any) {
    console.error('Error in send-welcome-email function:', error);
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