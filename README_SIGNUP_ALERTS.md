# 🚀 Configuration du Système d'Alerte d'Inscription avec Resend

## 📋 Vue d'ensemble

Ce système envoie automatiquement des emails lors de chaque nouvelle inscription sur SoftFacture via l'API Resend :

1. **📧 Alerte équipe** → Notification instantanée pour votre équipe
2. **🎉 Email de bienvenue** → Message personnalisé pour le nouveau client

## ⚙️ Configuration requise

### **1. Variables d'environnement Supabase**

Ajoutez ces variables dans votre projet Supabase (`Settings > API > Environment Variables`) :

```bash
# Configuration Resend
RESEND_API_KEY=re_votre_cle_api_resend

# Emails
FROM_EMAIL=noreply@softfacture.tn
ALERT_EMAIL=kameltalbi@gmail.com

# URL de l'application
APP_URL=https://softfacture.tn
```

### **2. Configuration Resend**

#### **Étape 1 : Récupérer votre clé API**
- Connectez-vous à [resend.com](https://resend.com)
- Allez dans "API Keys"
- Copiez votre clé API (commence par `re_`)

#### **Étape 2 : Vérifier votre domaine**
- Dans "Domains", vérifiez que `softfacture.tn` est configuré
- Si non, ajoutez-le et suivez les instructions DNS

#### **Étape 3 : Utiliser dans Supabase**
- `RESEND_API_KEY` = votre clé API Resend
- `FROM_EMAIL` = email vérifié sur votre domaine

### **3. Alternative : Email de test**

Si vous n'avez pas encore de domaine vérifié, vous pouvez utiliser :
```bash
FROM_EMAIL=onboarding@resend.dev
```

## 🚀 Déploiement

### **1. Déployer l'Edge Function**

```bash
# Dans le dossier supabase/functions/send-signup-alert
supabase functions deploy send-signup-alert
```

### **2. Appliquer la migration SQL**

```bash
# Dans le dossier racine du projet
supabase db push
```

### **3. Vérifier l'installation**

Connectez-vous à votre dashboard Supabase et vérifiez :

- **Edge Functions** → `send-signup-alert` est déployée
- **Database** → La fonction `trigger_signup_alert` existe
- **Logs** → Aucune erreur dans les Edge Functions

## 🧪 Test du système

### **1. Test via SQL**

```sql
-- Tester le système d'alerte
SELECT test_signup_alert();
```

### **2. Test via l'interface**

1. Créez un nouveau compte de test
2. Vérifiez que vous recevez l'email d'alerte
3. Vérifiez que le nouveau compte reçoit l'email de bienvenue

## 📊 Monitoring

### **1. Logs Supabase**

- **Edge Functions** → `send-signup-alert` → Logs
- **Database** → Logs des requêtes

### **2. Vérification des emails**

- **Alerte équipe** → Vérifiez votre boîte `kameltalbi@gmail.com`
- **Email de bienvenue** → Vérifiez la boîte du compte de test

## 🔧 Dépannage

### **Erreur SMTP**

```
Error: SMTP connection failed
```

**Solutions :**
- Vérifiez les variables d'environnement
- Testez la connexion SMTP manuellement
- Vérifiez que le port n'est pas bloqué par le firewall

### **Erreur d'authentification**

```
Error: Authentication failed
```

**Solutions :**
- Vérifiez le mot de passe d'application Gmail
- Assurez-vous que l'authentification à 2 facteurs est activée
- Régénérez le mot de passe d'application

### **Emails non reçus**

**Vérifications :**
- Spam/Junk mail
- Variables d'environnement correctes
- Logs Supabase sans erreur
- Fonction `test_signup_alert()` fonctionne

## 💰 Coûts estimés

### **Supabase Edge Functions**
- **Gratuit** jusqu'à 500,000 invocations/mois
- **Puis** $0.0001 par invocation

### **Resend**
- **Gratuit** jusqu'à 100 emails/jour
- **Puis** $0.80 pour 1,000 emails
- **Délivrabilité excellente** (99.9%)

**Estimation mensuelle :**
- 100 inscriptions = ~$0.01 (Supabase) + $0 (Resend)
- **Total : Moins de 1 centime par mois** 💰

## 🎯 Personnalisation

### **Modifier le template d'alerte équipe**

Éditez le fichier `supabase/functions/send-signup-alert/index.ts` :

```typescript
// Ligne ~40-60 : Modifiez le contenu HTML de l'email d'alerte
```

### **Modifier le template de bienvenue**

```typescript
// Ligne ~70-120 : Modifiez le contenu HTML de l'email de bienvenue
```

### **Ajouter des informations**

```typescript
// Ajoutez des champs dans organization_data ou user_data
// Puis utilisez-les dans les templates
```

## 🔒 Sécurité

- **Trigger SQL** : Exécuté avec `SECURITY DEFINER`
- **Validation** : Vérification des données d'entrée
- **Gestion d'erreurs** : Les erreurs n'empêchent pas l'inscription
- **Logs** : Toutes les tentatives sont enregistrées

## 📞 Support

En cas de problème :

1. **Vérifiez les logs** Supabase
2. **Testez la fonction** `test_signup_alert()`
3. **Vérifiez la configuration** SMTP
4. **Contactez l'équipe** si nécessaire

---

**🎉 Votre système d'alerte d'inscription est maintenant opérationnel !**
