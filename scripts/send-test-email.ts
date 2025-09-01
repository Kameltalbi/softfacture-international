#!/usr/bin/env node

/**
 * Script de test pour le système d'emails SoftFacture
 * Usage: node scripts/send-test-email.js test@example.com
 */

import dotenv from 'dotenv';
import { Resend } from 'resend';
import WelcomeEmail from '../src/components/emails/WelcomeEmail';
import { renderToString } from 'react-dom/server';

// Charger les variables d'environnement
dotenv.config({ path: '.env.local' });

// Configuration
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM || 'SoftFacture <contact@softfacture.com>';

// Validation de la configuration
if (!RESEND_API_KEY) {
  console.error('❌ ERREUR: RESEND_API_KEY non définie dans .env.local');
  console.log('💡 Ajoutez RESEND_API_KEY=re_votre_cle dans .env.local');
  process.exit(1);
}

// Initialiser Resend
const resend = new Resend(RESEND_API_KEY);

// Fonction principale
async function sendTestEmail(email: string) {
  try {
    console.log('🚀 Démarrage du test d\'envoi d\'email...');
    console.log(`📧 Email de test: ${email}`);
    console.log(`📤 Email d'expédition: ${FROM_EMAIL}`);
    
    // Rendre le template WelcomeEmail en HTML
    const emailHtml = renderToString(
      WelcomeEmail({
        firstName: 'Utilisateur Test',
        ctaUrl: 'https://softfacture.com/dashboard',
      })
    );
    
    console.log('📝 Template email rendu avec succès');
    
    // Envoyer l'email
    console.log('📤 Envoi de l\'email via Resend...');
    
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: '🧪 Test - Bienvenue sur SoftFacture 🚀',
      html: emailHtml,
    });
    
    if (result.error) {
      console.error('❌ Erreur lors de l\'envoi:', result.error);
      process.exit(1);
    }
    
    console.log('✅ Email envoyé avec succès !');
    console.log('📊 Détails:');
    console.log(`   - Message ID: ${result.data?.id}`);
    console.log(`   - À: ${email}`);
    console.log(`   - De: ${FROM_EMAIL}`);
    console.log(`   - Sujet: Test - Bienvenue sur SoftFacture 🚀`);
    
    // Instructions pour vérifier
    console.log('\n🔍 Pour vérifier:');
    console.log('   1. Vérifiez votre boîte email (et spam)');
    console.log('   2. Vérifiez le dashboard Resend');
    console.log('   3. Testez le webhook si configuré');
    
    return result.data?.id;
    
  } catch (error) {
    console.error('❌ Erreur critique:', error);
    process.exit(1);
  }
}

// Fonction pour tester l'API
async function testAPI(email: string) {
  try {
    console.log('\n🌐 Test de l\'API /api/emails/send-welcome...');
    
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const apiUrl = `${baseUrl}/api/emails/send-welcome`;
    
    console.log(`📡 URL de l'API: ${apiUrl}`);
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        firstName: 'Utilisateur Test API',
      }),
    });
    
    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ API testée avec succès !');
      console.log('📊 Réponse:', JSON.stringify(result, null, 2));
    } else {
      console.log('❌ Erreur API:', response.status, result);
    }
    
  } catch (error) {
    console.error('❌ Erreur test API:', error);
  }
}

// Fonction pour afficher l'aide
function showHelp() {
  console.log(`
📧 Script de test - Système d'emails SoftFacture

Usage:
  node scripts/send-test-email.js <email>

Exemples:
  node scripts/send-test-email.js test@example.com
  node scripts/send-test-email.js votre-email@gmail.com

Configuration requise dans .env.local:
  RESEND_API_KEY=re_votre_cle_api
  RESEND_FROM=SoftFacture <contact@softfacture.com>
  NEXT_PUBLIC_APP_URL=https://votre-domaine.com

Ce script:
  1. Envoie un email de test via Resend
  2. Teste l'API /api/emails/send-welcome
  3. Affiche les résultats et instructions de vérification
`);
}

// Point d'entrée principal
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }
  
  const email = args[0];
  
  // Validation basique de l'email
  if (!email.includes('@')) {
    console.error('❌ ERREUR: Email invalide');
    console.log('💡 Usage: node scripts/send-test-email.js test@example.com');
    process.exit(1);
  }
  
  console.log('🎯 Test du système d\'emails SoftFacture');
  console.log('=====================================\n');
  
  // Test 1: Envoi direct via Resend
  const messageId = await sendTestEmail(email);
  
  // Test 2: API (si l'app est en cours d'exécution)
  await testAPI(email);
  
  console.log('\n🎉 Test terminé !');
  console.log(`📧 Email de test envoyé à: ${email}`);
  if (messageId) {
    console.log(`🆔 Message ID: ${messageId}`);
  }
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesse rejetée non gérée:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Exception non capturée:', error);
  process.exit(1);
});

// Exécuter le script
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });
}






