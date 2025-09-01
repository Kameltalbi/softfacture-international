# Guide de Détection Automatique de Devise

## Vue d'ensemble

Ce système permet de détecter automatiquement la devise appropriée selon la localisation géographique de l'utilisateur, offrant une expérience utilisateur optimisée pour les marchés internationaux.

## Fonctionnalités

### ✅ Détection par IP (Recommandée)
- **Précision élevée** : Analyse de l'adresse IP pour déterminer le pays
- **Services multiples** : Utilise plusieurs services de géolocalisation pour la fiabilité
- **Fallback intelligent** : Bascule automatiquement vers d'autres méthodes si nécessaire

### ✅ Détection par navigateur
- **Langue du navigateur** : Utilise `navigator.language` pour estimer la localisation
- **Fuseau horaire** : Analyse du timezone pour affiner la détection
- **Méthode de secours** : Activée si la détection par IP échoue

### ✅ Gestion de la confiance
- **Niveaux de confiance** : `high`, `medium`, `low`
- **Indicateurs visuels** : Badges colorés pour informer l'utilisateur
- **Décisions intelligentes** : Prise en compte du niveau de confiance

## Architecture

### 1. Utilitaires de détection (`src/utils/currencyDetector.ts`)

```typescript
// Mapping complet pays -> devise
const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  'FR': 'EUR', 'US': 'USD', 'GB': 'GBP', 'TN': 'TND',
  // ... 200+ pays supportés
};

// Services de géolocalisation IP
const IP_SERVICES = [
  'https://ipapi.co/json/',
  'https://ip-api.com/json/',
  'https://api.ipgeolocation.io/ipgeo?apiKey=free'
];
```

### 2. Hook React (`src/hooks/useCurrencyDetection.ts`)

```typescript
export function useCurrencyDetection() {
  // Détection automatique avec cache localStorage
  // Actualisation manuelle
  // Gestion des erreurs
}
```

### 3. Paramètres de base de données

```sql
-- Colonnes ajoutées à la table organizations
ALTER TABLE organizations ADD COLUMN auto_currency_detection BOOLEAN DEFAULT true;
ALTER TABLE organizations ADD COLUMN detected_currency_code VARCHAR(3);
ALTER TABLE organizations ADD COLUMN currency_detection_confidence VARCHAR(10);
ALTER TABLE organizations ADD COLUMN detected_country_code VARCHAR(2);
ALTER TABLE organizations ADD COLUMN currency_detection_date TIMESTAMP;
```

## Utilisation

### 1. Détection automatique lors de l'inscription

```typescript
// Dans le processus d'inscription
const { detectedCurrency } = useCurrencyDetection();

if (detectedCurrency?.confidence === 'high') {
  // Appliquer automatiquement la devise détectée
  await applyDetectedCurrency();
}
```

### 2. Bannière de suggestion

```typescript
// Afficher une bannière suggérant la devise détectée
<CurrencyDetectionBanner 
  onCurrencySelect={handleCurrencySelect}
  showOnly={false}
/>
```

### 3. Paramètres utilisateur

```typescript
// Permettre à l'utilisateur de contrôler la détection
<CurrencyDetectionSettings />
```

## Services de géolocalisation IP

### Services utilisés (par ordre de priorité)

1. **ipapi.co** - Service gratuit, limite de 1000 requêtes/jour
2. **ip-api.com** - Service gratuit, limite de 45 requêtes/minute
3. **ipgeolocation.io** - Service gratuit avec clé API

### Configuration recommandée

```typescript
// Pour la production, utilisez des services payants
const IP_SERVICES = [
  'https://ipapi.co/json/', // 1000 req/jour gratuit
  'https://ip-api.com/json/', // 45 req/min gratuit
  'https://api.ipgeolocation.io/ipgeo?apiKey=VOTRE_CLE_API'
];
```

## Sécurité et confidentialité

### ✅ Données collectées
- **Pays uniquement** : Aucune adresse IP stockée
- **Cache local** : Informations stockées 24h en localStorage
- **Contrôle utilisateur** : Possibilité de désactiver la détection

### ✅ Conformité RGPD
- **Consentement** : L'utilisateur peut désactiver la fonctionnalité
- **Minimisation** : Seules les données nécessaires sont collectées
- **Transparence** : Explication claire du fonctionnement

## Performance

### ✅ Optimisations
- **Cache localStorage** : Évite les requêtes répétées
- **Timeout** : 3 secondes maximum par service
- **Fallback** : Bascule automatiquement en cas d'échec
- **Indexation** : Index sur les colonnes de détection

### ✅ Monitoring
```sql
-- Statistiques de détection
SELECT * FROM get_currency_detection_stats();
```

## Intégration avec les paiements

### 1. Stripe
```typescript
// Utiliser la devise détectée pour Stripe
const stripe = loadStripe(process.env.STRIPE_PUBLISHABLE_KEY, {
  locale: detectedCurrency?.country?.toLowerCase() || 'fr'
});
```

### 2. PayPal
```typescript
// Configuration PayPal avec la devise détectée
const paypalOptions = {
  currency: detectedCurrency?.currency || 'EUR',
  locale: detectedCurrency?.country?.toLowerCase() || 'fr_FR'
};
```

## Tests

### Tests unitaires
```typescript
// Test de détection par IP
test('detectCurrencyByIP should return correct currency for France', async () => {
  // Mock fetch pour simuler une réponse française
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ country_code: 'FR' })
    })
  );

  const result = await detectCurrencyByIP();
  expect(result.currency).toBe('EUR');
  expect(result.country).toBe('FR');
  expect(result.confidence).toBe('high');
});
```

### Tests d'intégration
```typescript
// Test de l'intégration complète
test('CurrencyDetectionBanner should display detected currency', () => {
  render(<CurrencyDetectionBanner onCurrencySelect={mockFn} />);
  
  expect(screen.getByText(/Devise détectée automatiquement/)).toBeInTheDocument();
  expect(screen.getByText(/EUR/)).toBeInTheDocument();
});
```

## Déploiement

### 1. Migration de base de données
```bash
# Exécuter la migration
supabase db push
```

### 2. Variables d'environnement
```env
# Optionnel : Clé API pour ipgeolocation.io
IPGEO_API_KEY=votre_cle_api
```

### 3. Monitoring
```typescript
// Ajouter des logs pour le monitoring
console.log('Currency detection:', {
  country: detectedCurrency?.country,
  currency: detectedCurrency?.currency,
  confidence: detectedCurrency?.confidence,
  timestamp: new Date().toISOString()
});
```

## Support des devises

### Devises principales supportées
- **EUR** : Euro (Europe)
- **USD** : Dollar américain (États-Unis)
- **GBP** : Livre sterling (Royaume-Uni)
- **TND** : Dinar tunisien (Tunisie)
- **MAD** : Dirham marocain (Maroc)
- **CAD** : Dollar canadien (Canada)
- **AUD** : Dollar australien (Australie)
- **JPY** : Yen japonais (Japon)
- **CHF** : Franc suisse (Suisse)

### Ajout de nouvelles devises
```typescript
// Ajouter dans COUNTRY_CURRENCY_MAP
'XX': 'XXX', // Code pays -> Code devise

// Ajouter dans getCurrencySymbol
'XXX': '¥', // Code devise -> Symbole

// Ajouter dans getCurrencyName
'XXX': 'Nom de la devise', // Code devise -> Nom complet
```

## FAQ

### Q: La détection fonctionne-t-elle avec un VPN ?
R: Oui, mais la précision peut être réduite. Le système utilise plusieurs méthodes de détection.

### Q: Comment désactiver la détection automatique ?
R: Dans les paramètres > Devises > Détection automatique, désactivez le switch.

### Q: Les données sont-elles stockées ?
R: Seul le pays et la devise sont stockés, aucune adresse IP n'est conservée.

### Q: Puis-je forcer une nouvelle détection ?
R: Oui, utilisez le bouton "Forcer une nouvelle détection" dans les paramètres.

## Support

Pour toute question ou problème :
1. Vérifiez les logs de la console
2. Testez avec différents services de géolocalisation
3. Consultez la documentation des services utilisés
4. Contactez l'équipe de développement

---

**Note** : Ce système est conçu pour être robuste et respectueux de la vie privée. Il offre une expérience utilisateur optimale tout en permettant un contrôle total sur la détection automatique. 