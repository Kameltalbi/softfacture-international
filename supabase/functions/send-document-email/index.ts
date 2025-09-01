import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DocumentEmailRequest {
  to: string;
  subject: string;
  message: string;
  documentId: string;
  documentType: 'invoice' | 'quote' | 'delivery_note' | 'credit_note';
  attachPdf: boolean;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestData: DocumentEmailRequest = await req.json();
    
    console.log("Document email request received:", {
      to: requestData.to,
      documentType: requestData.documentType,
      documentId: requestData.documentId,
      attachPdf: requestData.attachPdf
    });

    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

    // Initialize Supabase client with proper auth
    const authHeader = req.headers.get('Authorization')!;
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    });

    // Get document details from database
    let documentData: any;
    let tableName: string;
    let numberField: string;
    
    switch (requestData.documentType) {
      case 'invoice':
        tableName = 'invoices';
        numberField = 'invoice_number';
        break;
      case 'quote':
        tableName = 'quotes';
        numberField = 'quote_number';
        break;
      case 'delivery_note':
        tableName = 'delivery_notes';
        numberField = 'delivery_note_number';
        break;
      case 'credit_note':
        tableName = 'credit_notes';
        numberField = 'credit_note_number';
        break;
      default:
        throw new Error('Type de document non supporté');
    }

    console.log("Fetching document from table:", tableName, "with ID:", requestData.documentId);

    const { data: document, error: docError } = await supabase
      .from(tableName)
      .select(`
        *,
        clients (name, email)
      `)
      .eq('id', requestData.documentId)
      .maybeSingle();

    console.log("Database query result:", { document, docError });

    if (docError) {
      console.error("Database error:", docError);
      throw new Error(`Erreur de base de données: ${docError.message}`);
    }

    if (!document) {
      console.error("Document not found for ID:", requestData.documentId);
      throw new Error(`Document non trouvé avec l'ID: ${requestData.documentId}`);
    }

    // Get document items
    const { data: items, error: itemsError } = await supabase
      .from(`${tableName.slice(0, -1)}_items`)
      .select('*')
      .eq(`${requestData.documentType}_id`, requestData.documentId);

    if (itemsError) {
      console.error('Erreur lors de la récupération des articles:', itemsError);
    }

    const documentNumber = document[numberField] || 'N/A';
    const clientName = document.clients?.name || 'Client';

    // Email HTML template
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6A9C89; margin: 0;">SoftFacture</h1>
          <p style="color: #666; margin: 5px 0;">Solution de facturation professionnelle</p>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h2 style="color: #333; margin-top: 0;">
            ${requestData.documentType === 'invoice' ? 'Facture' : 
              requestData.documentType === 'quote' ? 'Devis' :
              requestData.documentType === 'delivery_note' ? 'Bon de livraison' : 'Avoir'} : 
            ${documentNumber}
          </h2>
          
          <p>Bonjour ${clientName},</p>
          
          <div style="background-color: white; padding: 15px; border-left: 4px solid #6A9C89; margin: 15px 0;">
            ${requestData.message}
          </div>
          
          ${requestData.attachPdf ? `
            <p style="margin-top: 20px;">
              <strong>Vous trouverez en pièce jointe le document au format PDF.</strong>
            </p>
          ` : ''}
          
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              Cordialement,<br>
              L'équipe SoftFacture
            </p>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px; margin: 0;">
            Cet email a été envoyé automatiquement depuis SoftFacture
          </p>
        </div>
      </div>
    `;

    console.log("Sending email with Resend...");

    const emailOptions: any = {
      from: "SoftFacture <noreply@softfacture.com>",
      to: requestData.to,
      subject: requestData.subject,
      html: emailHtml,
    };

    // TODO: Implement PDF generation and attachment
    // For now, we'll send the email without PDF attachment
    // The PDF generation would require implementing a PDF service
    if (requestData.attachPdf) {
      console.log("PDF attachment requested but not yet implemented");
      // Here we would generate and attach the PDF
    }

    const emailResponse = await resend.emails.send(emailOptions);

    console.log("Email sent successfully with Resend:", emailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Email envoyé avec succès",
        messageId: emailResponse.data?.id
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );

  } catch (error: any) {
    console.error("Error in send-document-email function:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || "Erreur lors de l'envoi de l'email" 
      }),
      {
        status: 500,
        headers: { 
          "Content-Type": "application/json", 
          ...corsHeaders 
        },
      }
    );
  }
};

serve(handler);