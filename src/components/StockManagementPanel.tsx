import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Package, 
  TrendingUp, 
  TrendingDown, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle,
  Info
} from 'lucide-react';
import { useProducts } from '@/hooks/useProducts';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface StockManagementPanelProps {
  onStockSync?: () => void;
}

export function StockManagementPanel({ onStockSync }: StockManagementPanelProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const { products, fetchProducts } = useProducts();
  const { toast } = useToast();
  const { profile } = useAuth();

  // Calculate statistics
  const totalProducts = products.length;
  const stockTrackedProducts = products.filter(p => p.track_stock === true);
  const nonTrackedProducts = products.filter(p => p.track_stock !== true);
  const lowStockProducts = stockTrackedProducts.filter(p => (p.stock_quantity || 0) > 0 && (p.stock_quantity || 0) < 10);
  const outOfStockProducts = stockTrackedProducts.filter(p => (p.stock_quantity || 0) === 0);

  const handleSyncStock = async () => {
    if (!profile?.organization_id) {
      toast({
        title: "Erreur",
        description: "Organisation non trouvée",
        variant: "destructive"
      });
      return;
    }

    setIsSyncing(true);
    setSyncResult(null);

    try {
      // Call the sync function
      const { data, error } = await supabase.rpc('sync_stock_for_existing_invoices' as any);

      if (error) {
        throw error;
      }

      setSyncResult(typeof data === 'string' ? data : "Stock synchronisé avec succès");
      
      toast({
        title: "Synchronisation réussie",
        description: typeof data === 'string' ? data : "Stock synchronisé avec succès",
      });

      // Refresh products to show updated stock levels
      await fetchProducts();
      
      // Notify parent component
      onStockSync?.();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error syncing stock:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la synchronisation du stock",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEnableStockTracking = async (productId: string) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ track_stock: true })
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "Suivi activé",
        description: "Le suivi de stock a été activé pour ce produit",
      });

      await fetchProducts();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error enabling stock tracking:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de l'activation du suivi de stock",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Stock Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Vue d'ensemble du stock
          </CardTitle>
          <CardDescription>
            Gestion automatique du stock lors de la validation des factures
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{totalProducts}</div>
              <div className="text-sm text-gray-600">Total produits</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stockTrackedProducts.length}</div>
              <div className="text-sm text-gray-600">Suivi activé</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{lowStockProducts.length}</div>
              <div className="text-sm text-gray-600">Stock faible</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{outOfStockProducts.length}</div>
              <div className="text-sm text-gray-600">Rupture</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stock Sync */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Synchronisation du stock
          </CardTitle>
          <CardDescription>
            Synchroniser le stock pour les factures validées existantes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Cette fonction met à jour automatiquement le stock pour toutes les factures validées 
              qui n'ont pas encore été prises en compte dans le calcul du stock.
            </AlertDescription>
          </Alert>

          <div className="flex items-center gap-4">
            <Button 
              onClick={handleSyncStock}
              disabled={isSyncing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSyncing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Synchronisation...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Synchroniser le stock
                </>
              )}
            </Button>

            {syncResult && (
              <Badge variant="outline" className="text-green-600">
                <CheckCircle className="h-4 w-4 mr-1" />
                {syncResult}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Products without stock tracking */}
      {nonTrackedProducts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Produits sans suivi de stock
            </CardTitle>
            <CardDescription>
              Ces produits ne sont pas suivis en stock. Activez le suivi pour qu'ils soient 
              automatiquement déduits lors de la validation des factures.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {nonTrackedProducts.slice(0, 5).map((product) => (
                <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{product.name}</div>
                    <div className="text-sm text-gray-600">{product.sku || 'Pas de SKU'}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEnableStockTracking(product.id)}
                  >
                    Activer le suivi
                  </Button>
                </div>
              ))}
              {nonTrackedProducts.length > 5 && (
                <div className="text-center text-sm text-gray-600 pt-2">
                  ... et {nonTrackedProducts.length - 5} autres produits
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* How it works */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Comment ça fonctionne
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                1
              </div>
              <div>
                <h4 className="font-medium">Activation du suivi</h4>
                <p className="text-sm text-gray-600">
                  Activez le suivi de stock pour vos produits dans la gestion des produits.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                2
              </div>
              <div>
                <h4 className="font-medium">Création de facture</h4>
                <p className="text-sm text-gray-600">
                  Créez une facture avec des produits ayant le suivi activé.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                3
              </div>
              <div>
                <h4 className="font-medium">Validation automatique</h4>
                <p className="text-sm text-gray-600">
                  Lorsque vous validez la facture (statut "envoyée"), le stock est automatiquement déduit.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                4
              </div>
              <div>
                <h4 className="font-medium">Suivi des mouvements</h4>
                <p className="text-sm text-gray-600">
                  Tous les mouvements de stock sont enregistrés avec traçabilité complète.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 