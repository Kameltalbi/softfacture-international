import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, Edit, Info, ArrowRight } from 'lucide-react';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { useCurrencies } from '@/hooks/useCurrencies';
import { useCurrency } from '@/contexts/CurrencyContext';

export function ExchangeRateSettings() {
  const { exchangeRates, isLoading, createExchangeRate, updateExchangeRate, deleteExchangeRate } = useExchangeRates();
  const { currencies } = useCurrencies();
  const { currency: defaultCurrency } = useCurrency();
  
  const [showForm, setShowForm] = useState(false);
  const [editingRate, setEditingRate] = useState<any>(null);
  const [formData, setFormData] = useState({
    from_currency_id: '',
    rate: ''
  });

  // Filtrer les devises pour exclure la devise par défaut des devises "from"
  const nonDefaultCurrencies = currencies.filter(c => c.code !== defaultCurrency.code);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.from_currency_id || !formData.rate) return;

    const rate = parseFloat(formData.rate);
    if (isNaN(rate) || rate <= 0) return;

    // Trouver l'ID de la devise par défaut
    const defaultCurrencyObj = currencies.find(c => c.code === defaultCurrency.code);
    if (!defaultCurrencyObj?.id) return;

    try {
      if (editingRate) {
        await updateExchangeRate.mutateAsync({
          id: editingRate.id,
          rate
        });
      } else {
        await createExchangeRate.mutateAsync({
          from_currency_id: formData.from_currency_id,
          to_currency_id: defaultCurrencyObj.id,
          rate
        });
      }
      
      setShowForm(false);
      setEditingRate(null);
      setFormData({ from_currency_id: '', rate: '' });
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error saving exchange rate:', error);
    }
  };

  const handleEdit = (rate: any) => {
    setEditingRate(rate);
    setFormData({
      from_currency_id: rate.from_currency_id,
      rate: rate.rate.toString()
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteExchangeRate.mutateAsync(id);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error deleting exchange rate:', error);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingRate(null);
    setFormData({ from_currency_id: '', rate: '' });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Taux de Change</CardTitle>
          <CardDescription>Chargement...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Taux de Change</CardTitle>
              <CardDescription>
                Configurez les taux de conversion vers votre devise par défaut
              </CardDescription>
            </div>
            {!showForm && nonDefaultCurrencies.length > 0 && (
              <Button onClick={() => setShowForm(true)}>
                <Plus size={16} className="mr-2" />
                Nouveau Taux
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Section d'information */}
          <Alert className="mb-6">
            <Info size={16} />
            <AlertDescription>
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-medium">
                  <span className="px-2 py-1 bg-primary/10 text-primary rounded text-sm">
                    {defaultCurrency.code}
                  </span>
                  <span>est votre devise par défaut</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Les taux de change permettent de convertir les montants des autres devises vers {defaultCurrency.name} ({defaultCurrency.code}) pour vos rapports et analyses.
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {nonDefaultCurrencies.length === 0 ? (
            <Alert>
              <Info size={16} />
              <AlertDescription>
                Vous devez d'abord créer d'autres devises dans la section "Devises" pour pouvoir configurer des taux de change.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {showForm && (
                <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">
                      {editingRate ? 'Modifier le taux de change' : 'Nouveau taux de change'}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Définissez combien d'unités de {defaultCurrency.code} équivalent à 1 unité de la devise source.
                    </p>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="from_currency">Devise source</Label>
                        <Select
                          value={formData.from_currency_id}
                          onValueChange={(value) => setFormData({ ...formData, from_currency_id: value })}
                          disabled={!!editingRate}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choisir une devise" />
                          </SelectTrigger>
                          <SelectContent>
                            {nonDefaultCurrencies.map((currency) => (
                              <SelectItem key={currency.id} value={currency.id}>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">{currency.code}</span>
                                  <span className="text-muted-foreground">- {currency.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground mt-1">
                          La devise à convertir
                        </p>
                      </div>
                      
                      <div>
                        <Label htmlFor="rate" className="flex items-center gap-2">
                          Taux de conversion
                        </Label>
                        {formData.from_currency_id && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                            <span className="font-mono">1 {currencies.find(c => c.id === formData.from_currency_id)?.code}</span>
                            <ArrowRight size={14} />
                            <span className="font-mono">? {defaultCurrency.code}</span>
                          </div>
                        )}
                        <Input
                          id="rate"
                          type="number"
                          step="0.000001"
                          min="0"
                          placeholder={`Ex: ${currencies.find(c => c.id === formData.from_currency_id)?.code === 'USD' ? '3.2' : '0.85'}`}
                          value={formData.rate}
                          onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                          required
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Combien de {defaultCurrency.code} pour 1 unité de la devise source
                        </p>
                      </div>
                    </div>
                    
                    {formData.from_currency_id && formData.rate && (
                      <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                        <p className="text-sm font-medium text-primary">
                          Exemple de conversion :
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          1 {currencies.find(c => c.id === formData.from_currency_id)?.code} = {formData.rate} {defaultCurrency.code}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          100 {currencies.find(c => c.id === formData.from_currency_id)?.code} = {(parseFloat(formData.rate || '0') * 100).toLocaleString('fr-FR')} {defaultCurrency.code}
                        </p>
                      </div>
                    )}
                    
                    <div className="flex gap-2">
                      <Button type="submit" disabled={createExchangeRate.isPending || updateExchangeRate.isPending}>
                        {editingRate ? 'Modifier le taux' : 'Créer le taux'}
                      </Button>
                      <Button type="button" variant="outline" onClick={handleCancel}>
                        Annuler
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}

          {nonDefaultCurrencies.length > 0 && (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Devise source</TableHead>
                    <TableHead>Devise cible</TableHead>
                    <TableHead>Taux de conversion</TableHead>
                    <TableHead>Exemple</TableHead>
                    <TableHead>Mis à jour</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exchangeRates.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <Info size={24} className="text-muted-foreground/50" />
                          <div>Aucun taux de change configuré</div>
                          <div className="text-sm">
                            Cliquez sur "Nouveau Taux" pour configurer votre premier taux de change.
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    exchangeRates.map((rate) => (
                      <TableRow key={rate.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium">
                              {rate.from_currency?.code}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {rate.from_currency?.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium">
                              {rate.to_currency?.code}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {rate.to_currency?.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-mono">
                            1 {rate.from_currency?.code} = {rate.rate} {rate.to_currency?.code}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-muted-foreground">
                            100 {rate.from_currency?.code} = {(rate.rate * 100).toLocaleString('fr-FR')} {rate.to_currency?.code}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {new Date(rate.updated_at).toLocaleDateString('fr-FR')}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(rate)}
                              title="Modifier le taux"
                            >
                              <Edit size={16} />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" title="Supprimer le taux">
                                  <Trash2 size={16} />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Supprimer le taux de change</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Êtes-vous sûr de vouloir supprimer le taux de change {rate.from_currency?.code} → {rate.to_currency?.code} ? 
                                    Cette action est irréversible et peut affecter vos conversions de devises.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(rate.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Supprimer
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}