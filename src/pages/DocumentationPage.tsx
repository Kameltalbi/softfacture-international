import { Header } from '@/components/homepage/Header';
import { Footer } from '@/components/homepage/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, Settings, Building, Banknote, FileText, Users, Shield, CheckCircle, Mail, Phone, MessageCircle } from 'lucide-react';

const DocumentationPage = () => {
  const sections = [
    {
      icon: <BookOpen className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "1. Connexion à votre compte",
      content: [
        "• Accédez à votre espace via l'URL de connexion fournie.",
        "• Entrez votre adresse e-mail et votre mot de passe.",
        "• En cas d'oubli, utilisez le lien Mot de passe oublié."
      ]
    },
    {
      icon: <Settings className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "2. Configuration initiale dans le tableau de bord",
      content: [
        "Dans le tableau de bord, en bas à gauche, cliquez sur Paramètres pour accéder aux différentes sections de configuration."
      ]
    },
    {
      icon: <Building className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "Section \"Organisation\"",
      content: [
        "• Renseignez les informations de votre entreprise (raison sociale, adresse, N° TVA…).",
        "• Importez votre logo (format PNG ou JPG recommandé).",
        "• Ces données apparaîtront sur tous vos documents."
      ]
    },
    {
      icon: <Banknote className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "Section \"Devise\"",
      content: [
        "• Choisissez la devise principale de votre entreprise.",
        "• Définissez les taux de change avec les autres devises que vous souhaitez utiliser dans vos ventes ou achats."
      ]
    },
    {
      icon: <FileText className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "Section \"Pied de page\"",
      content: [
        "• Complétez les mentions légales ou informations personnalisées (site web, mentions fiscales, coordonnées bancaires…) à afficher en bas de vos factures, devis, avoirs, etc."
      ]
    }
  ];

  const moreConfigSections = [
    {
      title: "Section \"Template\"",
      content: [
        "• Sélectionnez un modèle de présentation (template) pour vos documents PDF.",
        "• Vous pouvez prévisualiser le rendu et modifier le design ultérieurement."
      ]
    },
    {
      title: "Section \"Documentation\"",
      content: [
        "• Configurez les modèles de numérotation de vos documents :",
        "  - Préfixes (ex : FCT, DEV…)",
        "  - Format (ex : FCT-2024-0001)",
        "  - Réinitialisation annuelle ou mensuelle si nécessaire."
      ]
    },
    {
      title: "Section \"Taxes\"",
      content: [
        "• Créez les taux de TVA, timbres ou autres taxes que vous appliquez à vos ventes.",
        "• Vous pourrez ensuite les affecter à vos produits, services ou lignes de facture."
      ]
    },
    {
      title: "Section \"Collaborateurs\"",
      content: [
        "• Ajoutez vos collaborateurs avec leurs adresses e-mail.",
        "• Donnez-leur accès à SoftFacture en attribuant un rôle défini."
      ]
    },
    {
      title: "Section \"Rôles\"",
      content: [
        "• Définissez des rôles personnalisés (ex : Administrateur, Commercial, Comptable).",
        "• Pour chaque rôle, spécifiez les permissions : lecture, écriture, suppression, accès aux rapports…"
      ]
    }
  ];

  const workflowSections = [
    {
      icon: <Users className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "3. Préparer votre catalogue produits / services",
      subsections: [
        {
          title: "Étape 1 : Créer les catégories",
          content: [
            "• Allez dans la page Catégories",
            "• Chaque produit ou service doit obligatoirement être rattaché à une catégorie.",
            "• (ex : « Logiciels », « Formations », « Services techniques »…)"
          ]
        },
        {
          title: "Étape 2 : Ajouter vos produits / services",
          content: [
            "• Dans la page Produits, créez vos articles :",
            "  - Nom, description, prix unitaire, unité, TVA applicable",
            "  - Choix du suivi de stock si nécessaire"
          ]
        }
      ]
    },
    {
      icon: <Users className="h-6 w-6 text-[#6A9C89] mt-1" />,
      title: "4. Ajouter vos clients",
      content: [
        "• Allez dans la section Clients",
        "• Ajoutez les clients avec toutes les informations utiles :",
        "  - Nom / entreprise, contact, e-mail, adresse, N° fiscal..."
      ]
    }
  ];

  const documentSections = [
    {
      title: "Créer un devis",
      content: [
        "• Sélectionnez un client, ajoutez des lignes produits.",
        "• Le devis peut être exporté en PDF ou envoyé par e-mail.",
        "• Vous pouvez le convertir en facture en un clic."
      ]
    },
    {
      title: "Créer une facture",
      content: [
        "• Une facture ne peut pas être supprimée une fois créée pour des raisons légales.",
        "• Une facture impayée peut être modifiée ou annulée (statut : \"Annulée\") mais elle conserve toujours :",
        "  - son numéro",
        "  - sa date d'émission",
        "• ⚠️ Attention : Aucune facture ne peut être créée avec une date antérieure à la dernière facture émise.",
        "  Cette règle garantit la chronologie comptable et l'intégrité de votre numérotation."
      ]
    },
    {
      title: "Factures envoyées ou payées",
      content: [
        "• Une facture envoyée ou payée est verrouillée : elle ne peut plus être modifiée ni annulée.",
        "• Cela garantit l'intégrité comptable de vos documents."
      ]
    }
  ];

  const bestPractices = [
    "Vérifiez vos informations dans les paramètres avant de créer vos premiers documents.",
    "Utilisez les statuts pour suivre vos ventes : brouillon → validée → envoyée → payée.",
    "Archivez et suivez vos clients et produits dans le temps pour automatiser la gestion commerciale."
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#6A9C89]/10 to-background py-20">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <BookOpen className="h-12 w-12 text-[#6A9C89]" />
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              Guide de prise en main
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-4xl mx-auto">
            Bienvenue sur SoftFacture, votre solution professionnelle de facturation, devis, gestion de produits, taxes, devises et clients. Suivez les étapes ci-dessous pour configurer efficacement votre compte et commencer à facturer rapidement.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          
          {/* Initial Sections */}
          <div className="space-y-8 mb-16">
            {sections.map((section, index) => (
              <Card key={index} className="border-l-4 border-l-[#6A9C89]">
                <CardContent className="p-8">
                  <div className="flex items-start space-x-4">
                    {section.icon}
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-foreground mb-4">
                        {section.title}
                      </h2>
                      <ul className="space-y-2 text-muted-foreground">
                        {section.content.map((item, idx) => (
                          <li key={idx} className="text-lg leading-relaxed">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Additional Configuration Sections */}
          <Card className="mb-16">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                Autres sections de configuration
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {moreConfigSections.map((section, index) => (
                  <div key={index} className="p-4 bg-muted/50 rounded-lg">
                    <h3 className="text-lg font-semibold text-foreground mb-3">
                      {section.title}
                    </h3>
                    <ul className="space-y-1 text-muted-foreground">
                      {section.content.map((item, idx) => (
                        <li key={idx} className="text-sm leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Workflow Sections */}
          <div className="space-y-8 mb-16">
            {workflowSections.map((section, index) => (
              <Card key={index} className="border-l-4 border-l-[#6A9C89]">
                <CardContent className="p-8">
                  <div className="flex items-start space-x-4">
                    {section.icon}
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-foreground mb-4">
                        {section.title}
                      </h2>
                      {section.subsections ? (
                        <div className="space-y-6">
                          {section.subsections.map((subsection, idx) => (
                            <div key={idx}>
                              <h3 className="text-xl font-semibold text-foreground mb-3">
                                {subsection.title}
                              </h3>
                              <ul className="space-y-2 text-muted-foreground">
                                {subsection.content.map((item, itemIdx) => (
                                  <li key={itemIdx} className="text-lg leading-relaxed">
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <ul className="space-y-2 text-muted-foreground">
                          {section.content?.map((item, idx) => (
                            <li key={idx} className="text-lg leading-relaxed">
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Document Creation */}
          <Card className="mb-16 border-l-4 border-l-[#6A9C89]">
            <CardContent className="p-8">
              <div className="flex items-start space-x-4">
                <FileText className="h-6 w-6 text-[#6A9C89] mt-1" />
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    5. Créer vos documents de vente
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {documentSections.map((section, index) => (
                      <div key={index} className="p-4 bg-muted/50 rounded-lg">
                        <h3 className="text-lg font-semibold text-foreground mb-3">
                          {section.title}
                        </h3>
                        <ul className="space-y-1 text-muted-foreground">
                          {section.content.map((item, idx) => (
                            <li key={idx} className="text-sm leading-relaxed">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stock Management Section */}
          <Card className="mb-16 border-l-4 border-l-blue-500">
            <CardContent className="p-8">
              <div className="flex items-start space-x-4">
                <Shield className="h-6 w-6 text-blue-500 mt-1" />
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    6. Gestion du stock
                  </h2>
                  <div className="space-y-6">
                    
                    {/* Principe général */}
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-l-4 border-l-blue-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-blue-700 dark:text-blue-300">
                        📋 Principe général
                      </h3>
                      <p className="text-muted-foreground text-lg leading-relaxed mb-3">
                        Le stock de vos produits est géré de manière automatique et sécurisée selon les règles suivantes :
                      </p>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">•</span>
                          <span>Le stock n'est impacté qu'au moment de <strong>l'envoi</strong> de la facture ET du <strong>paiement complet</strong> de la facture</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">•</span>
                          <span>La création d'une facture ne diminue pas le stock immédiatement</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">•</span>
                          <span>Le stock est vérifié en temps réel au moment de l'envoi ou du paiement</span>
                        </li>
                      </ul>
                    </div>

                    {/* Paiement partiel */}
                    <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border-l-4 border-l-orange-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-orange-700 dark:text-orange-300">
                        💰 Paiement partiel et stock
                      </h3>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-orange-500 font-bold">•</span>
                          <span><strong>Le paiement partiel n'impacte PAS le stock</strong></span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-orange-500 font-bold">•</span>
                          <span>Seul le paiement complet (100%) déclenche la déduction du stock</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-orange-500 font-bold">•</span>
                          <span>Exemple : Sur une facture de 1000 DT, un paiement de 300 DT ne modifie pas le stock</span>
                        </li>
                      </ul>
                    </div>

                    {/* Scénario important */}
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border-l-4 border-l-red-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-red-700 dark:text-red-300">
                        ⚠️ Scénario important à comprendre
                      </h3>
                      <div className="space-y-3 text-muted-foreground">
                        <p className="text-lg leading-relaxed">
                          <strong>Situation :</strong> Vous créez une facture pour 10 produits alors que votre stock en contient 15.
                        </p>
                        <p className="text-lg leading-relaxed">
                          <strong>Entre temps :</strong> Une autre vente fait chuter votre stock à 5 produits.
                        </p>
                        <p className="text-lg leading-relaxed text-red-600 dark:text-red-400 font-semibold">
                          <strong>Conséquence :</strong> Votre première facture ne pourra pas être envoyée ou payée tant que le stock ne sera pas réalimenté !
                        </p>
                        <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/30 rounded">
                          <p className="text-sm">
                            💡 <strong>Solution :</strong> Alimentez votre stock pour atteindre au moins 10 produits disponibles, 
                            puis vous pourrez envoyer ou encaisser la facture.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Messages d'erreur */}
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border-l-4 border-l-yellow-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-yellow-700 dark:text-yellow-300">
                        🚨 Messages d'erreur possibles
                      </h3>
                      <p className="text-muted-foreground mb-3">
                        Si le stock est insuffisant au moment de l'envoi ou du paiement, vous verrez un message détaillé comme :
                      </p>
                      <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded font-mono text-sm text-red-600 dark:text-red-400">
                        <div>
                          "Stock insuffisant pour payer cette facture. Il manque :
                        </div>
                        <div>
                          - 5 unité(s) de "Produit A" (disponible: 5, demandé: 10)
                        </div>
                        <div>
                          Veuillez alimenter votre stock avant de marquer cette facture comme payée."
                        </div>
                      </div>
                    </div>

                    {/* Bonnes pratiques */}
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border-l-4 border-l-green-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-green-700 dark:text-green-300">
                        ✅ Bonnes pratiques pour la gestion du stock
                      </h3>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-green-500 font-bold">•</span>
                          <span>Surveillez régulièrement vos niveaux de stock dans la section "Gestion des stocks"</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-green-500 font-bold">•</span>
                          <span>Alimentez votre stock avant d'envoyer ou d'encaisser des factures importantes</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-green-500 font-bold">•</span>
                          <span>Utilisez les alertes de stock faible pour anticiper les réapprovisionnements</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-green-500 font-bold">•</span>
                          <span>Consultez l'historique des mouvements de stock pour tracer les opérations</span>
                        </li>
                      </ul>
                    </div>

                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Credit Notes Section */}
          <Card className="mb-16 border-l-4 border-l-purple-500">
            <CardContent className="p-8">
              <div className="flex items-start space-x-4">
                <CheckCircle className="h-6 w-6 text-purple-500 mt-1" />
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    7. Gestion des avoirs (notes de crédit)
                  </h2>
                  <div className="space-y-6">
                    
                    {/* Principe général */}
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border-l-4 border-l-purple-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-purple-700 dark:text-purple-300">
                        📋 Qu'est-ce qu'un avoir ?
                      </h3>
                      <p className="text-muted-foreground text-lg leading-relaxed mb-3">
                        Un avoir (ou note de crédit) est un document comptable qui annule ou diminue une facture précédemment émise. Il peut être utilisé pour :
                      </p>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-purple-500 font-bold">•</span>
                          <span>Corriger une erreur de facturation</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-purple-500 font-bold">•</span>
                          <span>Effectuer un remboursement client</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-purple-500 font-bold">•</span>
                          <span>Appliquer une remise commerciale a posteriori</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-purple-500 font-bold">•</span>
                          <span>Gérer les retours de marchandises</span>
                        </li>
                      </ul>
                    </div>

                    {/* Statuts des avoirs */}
                    <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border-l-4 border-l-orange-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-orange-700 dark:text-orange-300">
                        🏷️ Statuts des avoirs : Draft vs Validé
                      </h3>
                      <div className="space-y-4 text-muted-foreground">
                        <div className="border-l-2 border-orange-300 pl-4">
                          <h4 className="font-semibold text-orange-600 dark:text-orange-400 mb-2">📝 Statut "Draft" (Brouillon)</h4>
                          <ul className="space-y-1">
                            <li>• L'avoir est en cours de préparation</li>
                            <li>• <strong>N'impacte PAS le chiffre d'affaires</strong></li>
                            <li>• Peut être modifié ou supprimé</li>
                            <li>• Utile pour préparer l'avoir avant validation définitive</li>
                          </ul>
                        </div>
                        <div className="border-l-2 border-green-300 pl-4">
                          <h4 className="font-semibold text-green-600 dark:text-green-400 mb-2">✅ Statut "Validé"</h4>
                          <ul className="space-y-1">
                            <li>• L'avoir est officiellement comptabilisé</li>
                            <li>• <strong>Diminue automatiquement le chiffre d'affaires</strong></li>
                            <li>• Ne peut plus être modifié (intégrité comptable)</li>
                            <li>• Génère un document PDF officiel</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Impact sur le CA */}
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border-l-4 border-l-green-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-green-700 dark:text-green-300">
                        💰 Impact sur le chiffre d'affaires (CA)
                      </h3>
                      <div className="space-y-3 text-muted-foreground">
                        <p className="text-lg leading-relaxed">
                          <strong>Règle fondamentale :</strong> Seuls les avoirs avec le statut <strong>"Validé"</strong> affectent votre chiffre d'affaires dans le tableau de bord.
                        </p>
                        <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded">
                          <p className="text-sm">
                            <strong>Exemple :</strong> Si votre CA est de 100,000 DT et que vous validez un avoir de 5,000 DT,
                            votre nouveau CA affiché sera de 95,000 DT.
                          </p>
                        </div>
                        <p className="text-sm text-green-600 dark:text-green-400">
                          💡 Cette protection évite les erreurs comptables et vous permet de préparer vos avoirs sans impact immédiat.
                        </p>
                      </div>
                    </div>

                    {/* Comment valider */}
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-l-4 border-l-blue-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-blue-700 dark:text-blue-300">
                        🔄 Comment valider un avoir
                      </h3>
                      <ol className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">1.</span>
                          <span>Allez dans la page <strong>"Avoirs"</strong></span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">2.</span>
                          <span>Trouvez l'avoir en statut "Draft" à valider</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">3.</span>
                          <span>Cliquez sur les <strong>3 points</strong> (menu actions)</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">4.</span>
                          <span>Sélectionnez <strong>"Valider"</strong></span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-blue-500 font-bold">5.</span>
                          <span>Retournez au tableau de bord pour voir l'impact sur le CA</span>
                        </li>
                      </ol>
                    </div>

                    {/* Bonnes pratiques */}
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border-l-4 border-l-yellow-500">
                      <h3 className="text-xl font-semibold text-foreground mb-3 text-yellow-700 dark:text-yellow-300">
                        ⭐ Bonnes pratiques pour les avoirs
                      </h3>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start space-x-2">
                          <span className="text-yellow-500 font-bold">•</span>
                          <span>Préparez vos avoirs en mode "Draft" pour vérification</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-yellow-500 font-bold">•</span>
                          <span>Ne validez qu'après accord du client si nécessaire</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-yellow-500 font-bold">•</span>
                          <span>Vérifiez l'impact sur votre CA avant validation définitive</span>
                        </li>
                        <li className="flex items-start space-x-2">
                          <span className="text-yellow-500 font-bold">•</span>
                          <span>Documentez toujours la raison de l'avoir dans le champ "Notes"</span>
                        </li>
                      </ul>
                    </div>

                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Support Section */}
          <Card className="mb-16 bg-[#6A9C89]/5">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center space-x-3">
                <MessageCircle className="h-6 w-6 text-[#6A9C89]" />
                <span>Support & Contact</span>
              </h2>
              <p className="text-muted-foreground mb-6 text-lg">
                Pour toute question, assistance ou retour :
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-[#6A9C89]" />
                  <div>
                    <p className="font-semibold text-foreground">Email</p>
                    <a href="mailto:support@softfacture.com" className="text-[#6A9C89] hover:underline">
                      support@softfacture.com
                    </a>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-[#6A9C89]" />
                  <div>
                    <p className="font-semibold text-foreground">Téléphone</p>
                    <span className="text-muted-foreground">+216 55 053 505</span>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <MessageCircle className="h-5 w-5 text-[#6A9C89]" />
                  <div>
                    <p className="font-semibold text-foreground">Chat</p>
                    <span className="text-muted-foreground">Intégré dans votre espace client</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Best Practices */}
          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-8">
              <div className="flex items-start space-x-4">
                <CheckCircle className="h-6 w-6 text-green-500 mt-1" />
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-foreground mb-4">
                    ✅ Bonnes pratiques
                  </h2>
                  <ul className="space-y-3">
                    {bestPractices.map((practice, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground text-lg leading-relaxed">
                          {practice}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </section>

      <Footer />
    </div>
  );
};

export default DocumentationPage; 