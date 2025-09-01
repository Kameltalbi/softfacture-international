import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Plus, Edit2, Trash2, Tag, Users, Calendar as CalendarCheckIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_uses: number | null;
  current_uses: number;
  valid_from: string;
  valid_until: string | null;
  active: boolean;
  applicable_plans: string[];
  created_at: string;
  updated_at: string;
}

export const PromoCodesManagement = () => {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPromoCode, setSelectedPromoCode] = useState<PromoCode | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 0,
    max_uses: '',
    valid_from: new Date(),
    valid_until: undefined as Date | undefined,
    active: true,
    applicable_plans: [] as string[]
  });
  const { toast } = useToast();

  const fetchPromoCodes = async () => {
    try {
      const { data, error } = await supabase
        .from('promo_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPromoCodes((data || []).map(code => ({
        ...code,
        discount_type: code.discount_type as 'percentage' | 'fixed'
      })));
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching promo codes:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les codes promo",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      description: '',
      discount_type: 'percentage',
      discount_value: 0,
      max_uses: '',
      valid_from: new Date(),
      valid_until: undefined,
      active: true,
      applicable_plans: []
    });
  };

  const handleCreatePromoCode = async () => {
    try {
      const { error } = await supabase
        .from('promo_codes')
        .insert({
          code: formData.code.toUpperCase().trim(),
          description: formData.description || null,
          discount_type: formData.discount_type,
          discount_value: formData.discount_value,
          max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
          valid_from: format(formData.valid_from, 'yyyy-MM-dd'),
          valid_until: formData.valid_until ? format(formData.valid_until, 'yyyy-MM-dd') : null,
          active: formData.active,
          applicable_plans: formData.applicable_plans
        });

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Code promo créé avec succès"
      });

      setIsCreateModalOpen(false);
      resetForm();
      fetchPromoCodes();
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Error creating promo code:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de créer le code promo",
        variant: "destructive"
      });
    }
  };

  const handleEditPromoCode = async () => {
    if (!selectedPromoCode) return;

    try {
      const { error } = await supabase
        .from('promo_codes')
        .update({
          code: formData.code.toUpperCase().trim(),
          description: formData.description || null,
          discount_type: formData.discount_type,
          discount_value: formData.discount_value,
          max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
          valid_from: format(formData.valid_from, 'yyyy-MM-dd'),
          valid_until: formData.valid_until ? format(formData.valid_until, 'yyyy-MM-dd') : null,
          active: formData.active,
          applicable_plans: formData.applicable_plans
        })
        .eq('id', selectedPromoCode.id);

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Code promo mis à jour avec succès"
      });

      setIsEditModalOpen(false);
      setSelectedPromoCode(null);
      resetForm();
      fetchPromoCodes();
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Error updating promo code:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de mettre à jour le code promo",
        variant: "destructive"
      });
    }
  };

  const handleDeletePromoCode = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce code promo ?')) return;

    try {
      const { error } = await supabase
        .from('promo_codes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Code promo supprimé avec succès"
      });

      fetchPromoCodes();
    } catch (error: any) {
      process.env.NODE_ENV !== "production" && console.error('Error deleting promo code:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de supprimer le code promo",
        variant: "destructive"
      });
    }
  };

  const openEditModal = (promoCode: PromoCode) => {
    setSelectedPromoCode(promoCode);
    setFormData({
      code: promoCode.code,
      description: promoCode.description || '',
      discount_type: promoCode.discount_type,
      discount_value: promoCode.discount_value,
      max_uses: promoCode.max_uses ? promoCode.max_uses.toString() : '',
      valid_from: new Date(promoCode.valid_from),
      valid_until: promoCode.valid_until ? new Date(promoCode.valid_until) : undefined,
      active: promoCode.active,
      applicable_plans: promoCode.applicable_plans || []
    });
    setIsEditModalOpen(true);
  };

  const handlePlanChange = (plan: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      applicable_plans: checked 
        ? [...prev.applicable_plans, plan]
        : prev.applicable_plans.filter(p => p !== plan)
    }));
  };

  useEffect(() => {
    fetchPromoCodes();
  }, []);

  const stats = {
    total: promoCodes.length,
    active: promoCodes.filter(code => code.active).length,
    expired: promoCodes.filter(code => 
      code.valid_until && new Date(code.valid_until) < new Date()
    ).length,
    unlimited: promoCodes.filter(code => code.max_uses === null).length
  };

  const PromoCodeForm = ({ title, onSubmit, submitText }: {
    title: string;
    onSubmit: () => void;
    submitText: string;
  }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="code">Code promo *</Label>
          <Input
            id="code"
            placeholder="PROMO2025"
            value={formData.code}
            onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
            className="uppercase"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="discount_type">Type de remise *</Label>
          <Select 
            value={formData.discount_type} 
            onValueChange={(value: 'percentage' | 'fixed') => 
              setFormData(prev => ({ ...prev, discount_type: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percentage">Pourcentage (%)</SelectItem>
              <SelectItem value="fixed">Montant fixe</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="discount_value">
            Valeur de la remise * {formData.discount_type === 'percentage' ? '(%)' : '(€)'}
          </Label>
          <Input
            id="discount_value"
            type="number"
            min="0"
            max={formData.discount_type === 'percentage' ? 100 : undefined}
            value={formData.discount_value}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              discount_value: parseFloat(e.target.value) || 0 
            }))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="max_uses">Nombre max d'utilisations</Label>
          <Input
            id="max_uses"
            type="number"
            min="1"
            placeholder="Illimité"
            value={formData.max_uses}
            onChange={(e) => setFormData(prev => ({ ...prev, max_uses: e.target.value }))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Description du code promo..."
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Date de début *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !formData.valid_from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.valid_from ? format(formData.valid_from, "PPP", { locale: fr }) : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.valid_from}
                onSelect={(date) => date && setFormData(prev => ({ ...prev, valid_from: date }))}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label>Date de fin</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !formData.valid_until && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.valid_until ? format(formData.valid_until, "PPP", { locale: fr }) : "Pas de limite"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.valid_until}
                onSelect={(date) => setFormData(prev => ({ ...prev, valid_until: date }))}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="space-y-3">
        <Label>Plans applicables</Label>
        <div className="flex gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="essential"
              checked={formData.applicable_plans.includes('essential')}
              onCheckedChange={(checked) => handlePlanChange('essential', checked as boolean)}
            />
            <Label htmlFor="essential">Essentiel</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="pro"
              checked={formData.applicable_plans.includes('pro')}
              onCheckedChange={(checked) => handlePlanChange('pro', checked as boolean)}
            />
            <Label htmlFor="pro">Pro</Label>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Si aucun plan n'est sélectionné, le code sera applicable à tous les plans
        </p>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="active"
          checked={formData.active}
          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, active: checked }))}
        />
        <Label htmlFor="active">Code actif</Label>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => {
          setIsCreateModalOpen(false);
          setIsEditModalOpen(false);
          resetForm();
        }}>
          Annuler
        </Button>
        <Button onClick={onSubmit}>{submitText}</Button>
      </DialogFooter>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actifs</CardTitle>
            <div className="h-4 w-4 bg-green-500 rounded-full"></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expirés</CardTitle>
            <div className="h-4 w-4 bg-red-500 rounded-full"></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.expired}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Illimités</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.unlimited}</div>
          </CardContent>
        </Card>
      </div>

      {/* Create Promo Code */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Codes Promo</CardTitle>
              <CardDescription>Gérez les codes de réduction pour les utilisateurs</CardDescription>
            </div>
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouveau Code
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Créer un nouveau code promo</DialogTitle>
                  <DialogDescription>
                    Créez un code de réduction pour vos utilisateurs
                  </DialogDescription>
                </DialogHeader>
                <PromoCodeForm
                  title="Créer un code promo"
                  onSubmit={handleCreatePromoCode}
                  submitText="Créer"
                />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Remise</TableHead>
                  <TableHead>Utilisations</TableHead>
                  <TableHead>Validité</TableHead>
                  <TableHead>Plans</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promoCodes.map((promoCode) => {
                  const isExpired = promoCode.valid_until && new Date(promoCode.valid_until) < new Date();
                  const isMaxedOut = promoCode.max_uses && promoCode.current_uses >= promoCode.max_uses;
                  
                  return (
                    <TableRow key={promoCode.id}>
                      <TableCell className="font-mono font-bold">
                        {promoCode.code}
                      </TableCell>
                      <TableCell>
                        {promoCode.description || 'Aucune description'}
                      </TableCell>
                      <TableCell>
                        {promoCode.discount_type === 'percentage' 
                          ? `${promoCode.discount_value}%`
                          : `${promoCode.discount_value}€`
                        }
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{promoCode.current_uses}</span>
                          <span className="text-xs text-muted-foreground">
                            {promoCode.max_uses ? `/ ${promoCode.max_uses}` : '/ illimité'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span>Du {format(new Date(promoCode.valid_from), 'dd/MM/yyyy')}</span>
                          <span>
                            {promoCode.valid_until 
                              ? `Au ${format(new Date(promoCode.valid_until), 'dd/MM/yyyy')}`
                              : 'Pas de limite'
                            }
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {promoCode.applicable_plans.length === 0 ? (
                          <Badge variant="secondary">Tous</Badge>
                        ) : (
                          <div className="flex gap-1">
                            {promoCode.applicable_plans.map(plan => (
                              <Badge key={plan} variant="outline" className="text-xs">
                                {plan === 'essential' ? 'Essentiel' : 'Pro'}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          !promoCode.active ? 'secondary' :
                          isExpired ? 'destructive' :
                          isMaxedOut ? 'secondary' : 'default'
                        }>
                          {!promoCode.active ? 'Inactif' :
                           isExpired ? 'Expiré' :
                           isMaxedOut ? 'Épuisé' : 'Actif'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditModal(promoCode)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeletePromoCode(promoCode.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {promoCodes.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Aucun code promo créé pour le moment
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modifier le code promo</DialogTitle>
            <DialogDescription>
              Modifiez les paramètres du code de réduction
            </DialogDescription>
          </DialogHeader>
          <PromoCodeForm
            title="Modifier le code promo"
            onSubmit={handleEditPromoCode}
            submitText="Mettre à jour"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};