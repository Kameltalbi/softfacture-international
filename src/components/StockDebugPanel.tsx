import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface DiagnosticResult {
  step: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

export function StockDebugPanel() {
  // 🛡️ PROTECTION PRODUCTION - Debug panel accessible seulement en développement
  if (process.env.NODE_ENV === 'production') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">🚫 Accès Restreint</CardTitle>
          <CardDescription>
            Le panel de debug n'est disponible qu'en environnement de développement.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const [diagnostics, setDiagnostics] = useState<DiagnosticResult[]>([]);
  const [running, setRunning] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const addDiagnostic = (step: string, status: 'success' | 'error' | 'warning', message: string, details?: any) => {
    setDiagnostics(prev => [...prev, { step, status, message, details }]);
  };

  const runDiagnostics = async () => {
    setRunning(true);
    setDiagnostics([]);

    try {
      // 1. Check if user is authenticated
      addDiagnostic('Authentication', 'success', 'User is authenticated', { userId: user?.id });

      // 2. Check if get_user_organization_id function exists
      try {
        const { data: orgId, error: orgError } = await supabase.rpc('get_user_organization_id');
        
        if (orgError) {
          addDiagnostic('Organization ID Function', 'error', 'Function not found or error', { error: orgError.message });
          return;
        }
        
        addDiagnostic('Organization ID Function', 'success', 'Function works', { organizationId: orgId });
      } catch (error) {
        addDiagnostic('Organization ID Function', 'error', 'Function does not exist', { error: error.message });
        return;
      }

      // 3. Check products table
      try {
        const { data: products, error: productsError } = await supabase
          .from('products')
          .select('*')
          .limit(5);

        if (productsError) {
          addDiagnostic('Products Table', 'error', 'Cannot access products table', { error: productsError.message });
        } else {
          addDiagnostic('Products Table', 'success', `Found ${products.length} products`, { 
            products: products.map(p => ({ id: p.id, name: p.name, track_stock: p.track_stock }))
          });
        }
      } catch (error) {
        addDiagnostic('Products Table', 'error', 'Products table error', { error: error.message });
      }

      // 4. Check stock_movements table
      try {
        const { data: movements, error: movementsError } = await supabase
          .from('stock_movements')
          .select('*')
          .limit(5);

        if (movementsError) {
          addDiagnostic('Stock Movements Table', 'error', 'Cannot access stock_movements table', { error: movementsError.message });
        } else {
          addDiagnostic('Stock Movements Table', 'success', `Found ${movements.length} movements`, { movements });
        }
      } catch (error) {
        addDiagnostic('Stock Movements Table', 'error', 'Stock movements table error', { error: error.message });
      }

      // 5. Check global_settings table
      try {
        const { data: settings, error: settingsError } = await supabase
          .from('global_settings')
          .select('*')
          .limit(5);

        if (settingsError) {
          addDiagnostic('Global Settings Table', 'warning', 'Cannot access global_settings table', { error: settingsError.message });
        } else {
          addDiagnostic('Global Settings Table', 'success', `Found ${settings.length} settings`, { settings });
        }
      } catch (error) {
        addDiagnostic('Global Settings Table', 'warning', 'Global settings table error', { error: error.message });
      }

      // 6. Test sync function
      try {
        const { data: syncResult, error: syncError } = await supabase.rpc('sync_stock_for_existing_invoices');
        
        if (syncError) {
          addDiagnostic('Sync Function', 'error', 'Sync function failed', { error: syncError.message });
        } else {
          addDiagnostic('Sync Function', 'success', 'Sync function works', { result: syncResult });
        }
      } catch (error) {
        addDiagnostic('Sync Function', 'error', 'Sync function does not exist', { error: error.message });
      }

      // 7. Check invoices
      try {
        const { data: invoices, error: invoicesError } = await supabase
          .from('invoices')
          .select('*')
          .limit(5);

        if (invoicesError) {
          addDiagnostic('Invoices Table', 'error', 'Cannot access invoices table', { error: invoicesError.message });
        } else {
          addDiagnostic('Invoices Table', 'success', `Found ${invoices.length} invoices`, { 
            invoices: invoices.map(i => ({ id: i.id, number: i.invoice_number, status: i.status }))
          });
        }
      } catch (error) {
        addDiagnostic('Invoices Table', 'error', 'Invoices table error', { error: error.message });
      }

      toast({
        title: "Diagnostics terminés",
        description: "Vérifiez les résultats ci-dessous",
      });

    } catch (error) {
      addDiagnostic('General', 'error', 'Unexpected error', { error: error.message });
      toast({
        title: "Erreur",
        description: "Erreur lors des diagnostics",
        variant: "destructive"
      });
    } finally {
      setRunning(false);
    }
  };

  const clearDiagnostics = () => {
    setDiagnostics([]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'warning': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      default: return 'ℹ️';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Debug & Diagnostics</CardTitle>
          <CardDescription>
            Diagnostic complet du système de gestion de stock
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={runDiagnostics} 
              disabled={running}
              variant="default"
            >
              {running ? "Diagnostic en cours..." : "Lancer les diagnostics"}
            </Button>
            <Button 
              onClick={clearDiagnostics} 
              variant="outline"
            >
              Effacer
            </Button>
          </div>

          {diagnostics.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium">Résultats des diagnostics:</h3>
              {diagnostics.map((diagnostic, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <span>{getStatusIcon(diagnostic.status)}</span>
                    <span className={`font-medium ${getStatusColor(diagnostic.status)}`}>
                      {diagnostic.step}
                    </span>
                    <Badge variant={diagnostic.status === 'success' ? 'default' : diagnostic.status === 'error' ? 'destructive' : 'secondary'}>
                      {diagnostic.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{diagnostic.message}</p>
                  {diagnostic.details && (
                    <details className="mt-2">
                      <summary className="text-sm text-gray-500 cursor-pointer">Détails</summary>
                      <pre className="mt-1 text-xs bg-gray-100 p-2 rounded overflow-auto">
                        {JSON.stringify(diagnostic.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instructions de résolution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-red-600">Si "Organization ID Function" échoue:</h4>
              <p className="text-sm text-gray-600">
                La migration n'a pas été appliquée. Exécutez le SQL de migration dans Supabase.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium text-orange-600">Si "Sync Function" échoue:</h4>
              <p className="text-sm text-gray-600">
                Les fonctions de stock n'existent pas. Appliquez la migration complète.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium text-blue-600">Si tout fonctionne mais le sync échoue:</h4>
              <p className="text-sm text-gray-600">
                Vérifiez que vous avez des factures et des produits avec track_stock = true.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 