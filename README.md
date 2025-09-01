# Soft Facture - Solution de Facturation SaaS

**Soft Facture** est une solution complète de facturation SaaS conçue pour les PME et indépendants tunisiens et africains.

## 🚀 Fonctionnalités

- **Facturation complète** : Création, gestion et suivi des factures
- **Gestion des clients** : Base de données clients avec historique
- **Gestion des produits** : Catalogue produits avec gestion de stock
- **Devis et commandes** : Création de devis et bons de commande
- **Gestion des avoirs** : Création et suivi des avoirs/notes de crédit
- **Rapports et analyses** : Tableaux de bord et rapports détaillés
- **Multi-devises** : Support de plusieurs devises (TND, EUR, USD)
- **Gestion de stock** : Suivi automatique des stocks
- **Génération PDF** : Export professionnel en PDF
- **Interface moderne** : Design responsive et intuitif

## 🛠️ Technologies

- **Frontend** : React 18, TypeScript, Tailwind CSS, Shadcn/ui
- **Backend** : Supabase (PostgreSQL, Auth, Edge Functions)
- **PDF** : @react-pdf/renderer
- **Build** : Vite
- **Déploiement** : Vercel, Netlify, ou autre plateforme

## 📦 Installation

1. **Cloner le repository**
   ```bash
   git clone https://github.com/Kameltalbi/soft-facture-suite-saas.git
   cd soft-facture-suite-saas
   ```

2. **Installer les dépendances**
   ```bash
   npm install
   ```

3. **Configuration Supabase**
   - Créer un projet Supabase
   - Copier les variables d'environnement
   - Appliquer les migrations SQL

4. **Lancer en développement**
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Variables d'environnement

Créer un fichier `.env.local` :

```env
VITE_SUPABASE_URL=votre_url_supabase
VITE_SUPABASE_ANON_KEY=votre_clé_anon_supabase
```

### Migrations Supabase

Les migrations sont dans le dossier `supabase/migrations/`. Les appliquer dans l'ordre :

```sql
-- Appliquer toutes les migrations dans Supabase SQL Editor
```

## 🚀 Déploiement

### Vercel
1. Connecter le repository GitHub à Vercel
2. Configurer les variables d'environnement
3. Déployer automatiquement

### Netlify
1. Connecter le repository GitHub à Netlify
2. Configurer les variables d'environnement
3. Déployer automatiquement

## 📱 Utilisation

1. **Créer un compte** : Inscription avec email
2. **Configurer l'organisation** : Informations de l'entreprise
3. **Ajouter des clients** : Base de données clients
4. **Créer des produits** : Catalogue avec prix
5. **Générer des factures** : Interface intuitive
6. **Suivre les paiements** : Tableau de bord en temps réel

## 🤝 Contribution

Les contributions sont les bienvenues ! Pour contribuer :

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 📞 Support

- **Email** : contact@softfacture.com
- **Documentation** : [Wiki du projet](https://github.com/Kameltalbi/soft-facture-suite-saas/wiki)

---

**Soft Facture** - Simplifiez votre facturation, développez votre entreprise.
