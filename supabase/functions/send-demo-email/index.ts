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

// Demo Email Template Function
const createDemoEmail = (firstName: string) => {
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
    backgroundColor: '#F59E0B',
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
    React.createElement(Preview, null, 'Découvrez tout le potentiel de SoftFacture (30 min)'),
    React.createElement(Body, { style: main },
      React.createElement(Container, { style: container },
        React.createElement(Heading, { style: h1 }, 'Découvrez tout le potentiel de SoftFacture'),
        React.createElement(Text, { style: text }, `Bonjour ${firstName},`),
        React.createElement(Text, { style: text }, 
          'Vous utilisez SoftFacture depuis quelques jours maintenant. Nous espérons que l\'outil vous plaît !'
        ),
        React.createElement(Text, { style: text }, 
          'Pour vous aider à tirer le maximum de SoftFacture, notre équipe propose des ',
          React.createElement('strong', null, 'démonstrations personnalisées de 30 minutes'),
          ' entièrement gratuites.'
        ),
        React.createElement(Text, { style: text }, React.createElement('strong', null, 'Ce que vous découvrirez :')),
        React.createElement(Text, { style: list, dangerouslySetInnerHTML: { 
          __html: '• Les fonctionnalités avancées pour votre secteur<br/>• Comment optimiser votre workflow de facturation<br/>• Astuces et bonnes pratiques<br/>• Personnalisation selon vos besoins<br/>• Réponses à toutes vos questions'
        }}),
        React.createElement(Text, { style: text }, 
          'Cette démonstration est adaptée à votre profil et à vos objectifs. C\'est l\'occasion parfaite pour découvrir comment SoftFacture peut transformer votre gestion administrative.'
        ),
        React.createElement(Button, { 
          style: button, 
          href: 'mailto:contact@softfacture.com?subject=Demande de démonstration personnalisée' 
        }, 'Réserver ma démonstration gratuite'),
        React.createElement(Text, { style: text },
          React.createElement('strong', null, 'Vous préférez WhatsApp ?'),
          React.createElement('br'),
          'Contactez-nous directement au ',
          React.createElement(Link, { href: 'https://wa.me/21698704385', style: link }, '+216 98 704 385')
        ),
        React.createElement(Text, { style: text }, 
          'Nous nous adaptons à votre emploi du temps et pouvons organiser la visioconférence selon vos disponibilités.'
        ),
        React.createElement(Text, { style: text },
          React.createElement('strong', null, 'Ou contactez-nous par email :'),
          React.createElement('br'),
          React.createElement(Link, { href: 'mailto:contact@softfacture.com', style: link }, 'contact@softfacture.com')
        ),
        React.createElement(Text, { style: text }, 
          'Nous avons hâte de vous montrer tout ce que SoftFacture peut faire pour vous !'
        ),
        React.createElement(Text, { style: footer },
          'L\'équipe SoftFacture',
          React.createElement('br'),
          React.createElement(Link, { href: 'https://softfacture.com', style: link }, 'softfacture.com'),
          React.createElement('br'),
          '+216 98 704 385'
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

    // Get users who signed up 5 days ago and haven't received demo email
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
    
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select(`
        user_id,
        first_name,
        email,
        organization_id,
        created_at
      `)
      .gte('created_at', fiveDaysAgo.toISOString())
      .lt('created_at', new Date(fiveDaysAgo.getTime() + 24 * 60 * 60 * 1000).toISOString());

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
      console.log('No users found for demo email');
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
        // Check if demo email already sent
        const { data: existingLog } = await supabase
          .from('email_log')
          .select('id')
          .eq('user_id', user.user_id)
          .eq('template', 'demo')
          .single();

        if (existingLog) {
          console.log('Demo email already sent for user:', user.user_id);
          continue;
        }

        // Generate email HTML
        const emailHtml = await renderAsync(createDemoEmail(user.first_name || 'Cher utilisateur'));

        const subject = 'Découvrez tout le potentiel de SoftFacture (30 min)';

        // Send email
        const { data, error } = await resend.emails.send({
          from: 'SoftFacture <onboarding@resend.dev>',
          to: [user.email],
          subject: subject,
          html: emailHtml,
        });

        if (error) {
          console.error('Error sending demo email to:', user.email, error);
          errorCount++;
          
          // Log failed attempt
          await supabase.from('email_log').insert({
            user_id: user.user_id,
            organization_id: user.organization_id,
            template: 'demo',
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
            template: 'demo',
            email_address: user.email,
            subject: subject,
            status: 'sent',
          });

          sentCount++;
          console.log('Demo email sent successfully to:', user.email);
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
    console.error('Error in send-demo-email function:', error);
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