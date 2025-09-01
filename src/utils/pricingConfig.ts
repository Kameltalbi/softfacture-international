export interface PricingPlan {
  name: string;
  biennialPrice: number; // 2 fois par an
  yearlyPrice: number;
  currency: string;
  symbol: string;
  maxUsers: number;
  additionalUserPrice: number;
  popular?: boolean;
  features: string[];
  excluded?: string[];
}

export interface PricingConfig {
  plans: PricingPlan[];
  paymentMethods: Array<{
    title: string;
    details: string[];
  }>;
}

// Configuration pour la Tunisie
const TUNISIA_PRICING: PricingConfig = {
  plans: [
    {
      name: "Plan Essentiel",
      biennialPrice: 150, // 2 fois par an
      yearlyPrice: 300,
      currency: 'TND',
      symbol: 'د.ت',
      maxUsers: 2,
      additionalUserPrice: 20,
      popular: false,
      features: [
        "Devis, factures, avoirs",
        "Paiements partiels et recouvrement",
        "Bons de livraison",
        "Gestion du stock",
        "Fiches clients, produits, services",
        "Rapports : CA par mois et par client",
        "TVA et taxes personnalisées (%) ou VA",
        "Mentions et pied de page",
        "Archivage des documents (12 mois après la fin de l'année)",
        "Support : Email (48h)"
      ],
      excluded: [
        "Fiches fournisseurs",
        "Bons de commande fournisseurs",
        "Templates PDF personnalisés",
        "Rapports avancés (produits, impayés, etc.)",
        "Support prioritaire (WhatsApp, téléphone)"
      ]
    },
    {
      name: "Plan Pro",
      biennialPrice: 200, // 2 fois par an
      yearlyPrice: 400,
      currency: 'TND',
      symbol: 'د.ت',
      maxUsers: 3,
      additionalUserPrice: 20,
      popular: true,
      features: [
        "Devis, factures, avoirs",
        "Paiements partiels et recouvrement",
        "Bons de livraison",
        "Gestion du stock",
        "Fiches clients, produits, services",
        "Rapports : CA par mois et par client",
        "TVA et taxes personnalisées (%) ou VA",
        "Mentions et pied de page",
        "Archivage des documents (Illimité)",
        "Fiches fournisseurs",
        "Bons de commande fournisseurs",
        "Templates PDF personnalisés",
        "Rapports avancés (produits, impayés, etc.)",
        "Support prioritaire (WhatsApp, téléphone)"
      ],
      excluded: []
    }
  ],
  paymentMethods: [
    {
      title: "Virement bancaire",
      details: [
        "RIB: TN59 10 810 0000000000000000",
        "Banque: ATTIJARI BANK",
        "SWIFT: BSTUTNTT",
        "Bénéficiaire: ABC Archibat"
      ]
    },
    {
      title: "Paiement physique",
      details: [
        "Paiement par chèque à nos bureaux",
        "Paiement en espèces",
        "Reçu immédiat",
        "Adresse: 3 Rue Einstein, 2036 La Soukra, Tunisie"
      ]
    }
  ]
};

// Configuration pour l'international
const INTERNATIONAL_PRICING: PricingConfig = {
  plans: [
    {
      name: "Plan Essentiel",
      biennialPrice: 0, // Pas de paiement biennal
      yearlyPrice: 180,
      currency: 'USD',
      symbol: '$',
      maxUsers: 2,
      additionalUserPrice: 15,
      popular: false,
      features: [
        "Quotes, invoices, credit notes",
        "Partial payments and collections",
        "Delivery notes",
        "Stock management",
        "Clients, products, services files",
        "Reports: Revenue per month and client",
        "VAT and custom taxes (%) or fixed amount",
        "Custom mentions and footer",
        "Document archiving (12 months after year end)",
        "Support: Email (48h)"
      ],
      excluded: [
        "Supplier files",
        "Supplier purchase orders",
        "Custom PDF templates",
        "Advanced reports (products, overdue, etc.)",
        "Priority support (WhatsApp, phone)"
      ]
    },
    {
      name: "Plan Pro",
      biennialPrice: 0, // Pas de paiement biennal
      yearlyPrice: 230,
      currency: 'USD',
      symbol: '$',
      maxUsers: 3,
      additionalUserPrice: 15,
      popular: true,
      features: [
        "Quotes, invoices, credit notes",
        "Partial payments and collections",
        "Delivery notes",
        "Stock management",
        "Clients, products, services files",
        "Reports: Revenue per month and client",
        "VAT and custom taxes (%) or fixed amount",
        "Custom mentions and footer",
        "Document archiving (Unlimited)",
        "Supplier files",
        "Supplier purchase orders",
        "Custom PDF templates",
        "Advanced reports (products, overdue, etc.)",
        "Priority support (WhatsApp, phone)"
      ],
      excluded: []
    }
  ],
  paymentMethods: [
    {
      title: "Paiement par carte",
      details: [
        "Paiement immédiat et sécurisé",
        "Cartes Visa, Mastercard, American Express",
        "Protection SSL et cryptage 256-bit",
        "Confirmation instantanée"
      ]
    },
    {
      title: "Virement bancaire",
      details: [
        "Paiement par transfert bancaire",
        "Instructions envoyées par email",
        "Confirmation sous 24-48h",
        "Support disponible"
      ]
    }
  ]
};



/**
 * Obtient la configuration de prix selon le pays
 */
export const getPricingConfig = (): PricingConfig => {
  return TUNISIA_PRICING;
};

/**
 * Configuration par défaut (Tunisie)
 */
export function getDefaultPricingConfig(): PricingConfig {
  return TUNISIA_PRICING;
}

/**
 * Obtient toutes les configurations disponibles
 */
export function getAllPricingConfigs(): Record<string, PricingConfig> {
  return {
    TN: TUNISIA_PRICING,
    INT: INTERNATIONAL_PRICING
  };
}

/**
 * Formate un prix selon la devise
 */
export function formatPrice(amount: number, currency: string, symbol: string): string {
  if (currency === 'TND') {
    return `${amount} ${symbol}`;
  } else if (currency === 'USD') {
    return `${symbol}${amount}`;
  }
  return `${amount} ${currency}`;
} 