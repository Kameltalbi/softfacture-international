import React from 'react';

interface WelcomeEmailProps {
  firstName?: string;
  ctaUrl: string;
}

export const WelcomeEmail: React.FC<WelcomeEmailProps> = ({ firstName, ctaUrl }) => {
  const greeting = firstName ? `Bonjour ${firstName} !` : 'Bonjour !';
  
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Bienvenue sur SoftFacture</title>
        <style dangerouslySetInnerHTML={{
          __html: `
            @media only screen and (max-width: 600px) {
              .container { width: 100% !important; padding: 10px !important; }
              .header { padding: 20px 10px !important; }
              .content { padding: 20px 10px !important; }
              .cta-button { display: block !important; width: 100% !important; text-align: center !important; }
            }
          `
        }} />
      </head>
      <body style={{ margin: 0, padding: 0, fontFamily: 'Arial, sans-serif', backgroundColor: '#f5f7f6' }}>
        <table role="presentation" cellSpacing={0} cellPadding={0} border={0} width="100%" style={{backgroundColor: '#f5f7f6'}}>
          <tr>
            <td align="center" style={{padding: '20px 0'}}>
              <table role="presentation" cellSpacing={0} cellPadding={0} border={0} width={600} className="container" style={{backgroundColor: '#ffffff', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'}}>
                
                <tr>
                  <td className="header" style={{background: 'linear-gradient(135deg, #6A9C89 0%, #5A8A75 100%)', padding: '40px 30px', textAlign: 'center', borderRadius: '8px 8px 0 0'}}>
                    <h1 style={{margin: 0, color: '#ffffff', fontSize: '28px', fontWeight: 'bold'}}>
                      🎉 Bienvenue sur SoftFacture !
                    </h1>
                    <p style={{margin: '10px 0 0 0', color: '#ffffff', fontSize: '16px', opacity: 0.9}}>
                      Votre solution de facturation professionnelle
                    </p>
                  </td>
                </tr>
                
                <tr>
                  <td className="content" style={{padding: '40px 30px'}}>
                    <h2 style={{margin: '0 0 20px 0', color: '#2c3e50', fontSize: '24px'}}>
                      {greeting}
                    </h2>
                    
                    <p style={{margin: '0 0 20px 0', color: '#555', lineHeight: 1.6, fontSize: '16px'}}>
                      Nous sommes ravis de vous accueillir sur SoftFacture ! Votre compte a été créé avec succès et vous pouvez dès maintenant commencer à facturer vos clients.
                    </p>
                    
                    <div style={{background: '#f8f9fa', padding: '25px', borderRadius: '8px', margin: '25px 0', borderLeft: '4px solid #6A9C89'}}>
                      <h3 style={{margin: '0 0 15px 0', color: '#6A9C89', fontSize: '18px'}}>
                        ✨ Ce que vous pouvez faire dès maintenant :
                      </h3>
                      <ul style={{margin: 0, paddingLeft: '20px', color: '#555', lineHeight: 1.8}}>
                        <li><strong>Créer des devis et factures</strong> en quelques clics</li>
                        <li><strong>Gérer vos clients</strong> et leurs informations</li>
                        <li><strong>Suivre vos paiements</strong> et relances automatiques</li>
                        <li><strong>Exporter en PDF</strong> avec votre branding</li>
                        <li><strong>Accéder partout</strong> depuis votre mobile ou ordinateur</li>
                      </ul>
                    </div>
                    
                    <div style={{textAlign: 'center', margin: '35px 0'}}>
                      <a href={ctaUrl} 
                         className="cta-button"
                         style={{background: '#6A9C89', color: '#ffffff', padding: '16px 32px', textDecoration: 'none', borderRadius: '25px', fontWeight: 'bold', fontSize: '16px', display: 'inline-block', boxShadow: '0 4px 12px rgba(106, 156, 137, 0.3)'}}>
                        🚀 Se connecter à mon compte
                      </a>
                    </div>
                    
                    <div style={{background: '#e8f5e8', padding: '20px', borderRadius: '8px', margin: '25px 0'}}>
                      <h4 style={{margin: '0 0 10px 0', color: '#2c5aa0', fontSize: '16px'}}>
                        💡 Besoin d'aide pour commencer ?
                      </h4>
                      <p style={{margin: 0, color: '#555', fontSize: '14px'}}>
                        Notre équipe est là pour vous accompagner ! N'hésitez pas à nous contacter si vous avez des questions.
                      </p>
                    </div>
                    
                    <div style={{background: '#fff3cd', padding: '15px', borderRadius: '6px', margin: '25px 0', border: '1px solid #ffeaa7'}}>
                      <p style={{margin: 0, color: '#856404', fontSize: '13px', textAlign: 'center'}}>
                        🔒 Vos données sont sécurisées et confidentielles. SoftFacture respecte le RGPD.
                      </p>
                    </div>
                  </td>
                </tr>
                
                <tr>
                  <td style={{background: '#2c3e50', padding: '25px 30px', textAlign: 'center', borderRadius: '0 0 8px 8px'}}>
                    <p style={{margin: '0 0 10px 0', color: '#bdc3c7', fontSize: '14px'}}>
                      Merci de faire confiance à SoftFacture pour votre facturation !
                    </p>
                    <p style={{margin: 0, color: '#95a5a6', fontSize: '12px'}}>
                      © 2025 SoftFacture. Tous droits réservés.
                    </p>
                    <div style={{marginTop: '15px'}}>
                      <a href="mailto:support@softfacture.com" style={{color: '#6A9C89', textDecoration: 'none', fontSize: '12px', margin: '0 10px'}}>
                        Support
                      </a>
                      <span style={{color: '#95a5a6'}}>|</span>
                      <a href="https://softfacture.com" style={{color: '#6A9C89', textDecoration: 'none', fontSize: '12px', margin: '0 10px'}}>
                        Site web
                      </a>
                    </div>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  );
};

export default WelcomeEmail;

