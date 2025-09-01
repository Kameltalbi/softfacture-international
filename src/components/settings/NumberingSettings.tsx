
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Hash, Plus, CheckCircle, RefreshCw, AlertTriangle, Calendar, Info } from 'lucide-react';
import { DocumentNumbering } from '@/types/settings';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface NumberingSettingsProps {
  numberings: DocumentNumbering[];
  onUpdateNumbering: (id: string, data: Partial<DocumentNumbering>) => void;
  onAddNumbering: (data: Omit<DocumentNumbering, 'id' | 'tenant_id'>) => void;
}

const getCurrentYear = () => new Date().getFullYear();

const DOCUMENT_TYPES = [
  { key: 'invoice', label: 'Factures', defaultPrefix: `F${getCurrentYear()}-` },
  { key: 'quote', label: 'Devis', defaultPrefix: `DEVIS-${getCurrentYear()}-` },
  { key: 'delivery_note', label: 'Bons de livraison', defaultPrefix: `BL-${getCurrentYear()}-` },
  { key: 'credit_note', label: 'Avoirs', defaultPrefix: `AV-${getCurrentYear()}-` },
];

const FORMAT_OPTIONS = [
  { value: 'incremental', label: 'Incrémental simple (1, 2, 3...)' },
  { value: 'yearly', label: 'Format annuel (2024-0001)' },
  { value: 'monthly', label: 'Format mensuel (202401-001)' },
];

const RESET_OPTIONS = [
  { value: 'never', label: 'Jamais' },
  { value: 'monthly', label: 'Mensuelle' },
  { value: 'yearly', label: 'Annuelle' },
];

export function NumberingSettings({ numberings, onUpdateNumbering, onAddNumbering }: NumberingSettingsProps) {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<DocumentNumbering>>({});
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [yearStats, setYearStats] = useState<Array<{document_type: string, year: number, count: number}>>([]);
  const [newDocumentData, setNewDocumentData] = useState({
    document_type: '',
    prefix: '',
    next_number: 1,
    reset_frequency: 'yearly' as const,
    format: 'yearly' as const
  });

  const startEditing = (numbering: DocumentNumbering) => {
    setEditingId(numbering.id);
    setFormData(numbering);
  };

  const handleSave = () => {
    if (editingId && formData) {
      onUpdateNumbering(editingId, formData);
      setEditingId(null);
      setFormData({});
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData({});
  };

  const handleAddDocument = () => {
    const existingTypes = numberings.map(n => n.document_type);
    const isAlreadyCreated = existingTypes.includes(newDocumentData.document_type as any);
    
    if (isAlreadyCreated) {
      toast({
        title: 'Type de document déjà configuré',
        description: 'Ce type de document a déjà une séquence de numérotation configurée.',
        variant: 'destructive',
      });
      return;
    }
    
    if (newDocumentData.document_type && newDocumentData.prefix) {
      onAddNumbering({
        document_type: newDocumentData.document_type as any,
        prefix: newDocumentData.prefix,
        next_number: newDocumentData.next_number,
        reset_frequency: newDocumentData.reset_frequency,
        format: newDocumentData.format
      });
      
      // Reset form
      setNewDocumentData({
        document_type: '',
        prefix: '',
        next_number: 1,
        reset_frequency: 'yearly',
        format: 'yearly'
      });
      setShowAddDialog(false);
    }
  };

  const getDocumentTypeLabel = (type: string) => {
    return DOCUMENT_TYPES.find(t => t.key === type)?.label || type;
  };

  const getAvailableDocumentTypes = () => {
    const existingTypes = numberings.map(n => n.document_type);
    return DOCUMENT_TYPES.map(type => ({
      ...type,
      isCreated: existingTypes.includes(type.key as any)
    }));
  };

  const handleDocumentTypeChange = (documentType: string) => {
    const selectedType = DOCUMENT_TYPES.find(t => t.key === documentType);
    const existingTypes = numberings.map(n => n.document_type);
    const isAlreadyCreated = existingTypes.includes(documentType as any);
    
    setNewDocumentData(prev => ({
      ...prev,
      document_type: documentType,
      prefix: selectedType?.defaultPrefix || ''
    }));
  };

  const handleResetForNewYear = async () => {
    if (!numberings.length) {
      toast({
        title: "Erreur",
        description: "Aucune séquence à réinitialiser",
        variant: "destructive"
      });
      return;
    }

    setIsResetting(true);
    try {
      // Réinitialiser toutes les séquences à 1 pour la nouvelle année
      const { error } = await supabase
        .from('document_numberings')
        .update({ 
          next_number: 1,
          updated_at: new Date().toISOString()
        })
        .in('id', numberings.map(n => n.id));

      if (error) throw error;

      // Plus besoin de supprimer des séquences car on utilise maintenant document_numberings directement
      // La réinitialisation des next_number suffit

      toast({
        title: "Succès",
        description: "Numérotation réinitialisée pour la nouvelle année !",
      });
      setShowResetDialog(false);
      
      // Rafraîchir les données
      window.location.reload();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Erreur lors de la réinitialisation:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la réinitialisation",
        variant: "destructive"
      });
    } finally {
      setIsResetting(false);
    }
  };

  // Fetch year-based statistics
  useEffect(() => {
    const fetchYearStats = async () => {
      if (!profile?.organization_id) return;

      try {
        // Plus besoin de récupérer des stats par année car on utilise maintenant document_numberings
        // Les statistiques peuvent être obtenues directement depuis les numéros actuels
        setYearStats([]);
      } catch (error) {
        process.env.NODE_ENV !== "production" && console.error('Error in year stats:', error);
      }
    };

    fetchYearStats();
  }, [profile?.organization_id]);

  const currentYear = new Date().getFullYear();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Hash className="h-5 w-5" />
              Numérotation des documents
            </CardTitle>
            <CardDescription>
              Configurez les préfixes et formats de numérotation pour chaque type de document
            </CardDescription>
          </div>
          
          <div className="flex gap-2">
            <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Réinitialiser pour nouvelle année
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-orange-500" />
                    Réinitialiser la numérotation
                  </DialogTitle>
                  <DialogDescription>
                    Cette action va remettre tous les compteurs de numérotation à 1 pour tous les types de documents. 
                    <br /><br />
                    <strong>Attention :</strong> Cette action est irréversible et est généralement utilisée en début d'année comptable.
                    <br /><br />
                    Êtes-vous sûr de vouloir continuer ?
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowResetDialog(false)}>
                    Annuler
                  </Button>
                  <Button 
                    onClick={handleResetForNewYear}
                    disabled={isResetting}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    {isResetting ? "Réinitialisation..." : "Réinitialiser"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Ajouter document
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter un type de document</DialogTitle>
                <DialogDescription>
                  Créez une nouvelle séquence de numérotation pour un type de document
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="document_type">Type de document</Label>
                  <Select
                    value={newDocumentData.document_type}
                    onValueChange={handleDocumentTypeChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un type de document" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableDocumentTypes().map((type) => (
                        <SelectItem key={type.key} value={type.key}>
                          <div className="flex items-center justify-between w-full">
                            <span>{type.label}</span>
                            {type.isCreated && (
                              <Badge variant="secondary" className="ml-2 flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Créé
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="prefix">Préfixe</Label>
                  <Input
                    id="prefix"
                    value={newDocumentData.prefix}
                    onChange={(e) => setNewDocumentData(prev => ({
                      ...prev,
                      prefix: e.target.value
                    }))}
                    placeholder={`Ex: FACT-${getCurrentYear()}-`}
                  />
                </div>
                
                <div>
                  <Label htmlFor="next_number">Numéro de départ</Label>
                  <Input
                    id="next_number"
                    type="number"
                    value={newDocumentData.next_number}
                    onChange={(e) => setNewDocumentData(prev => ({
                      ...prev,
                      next_number: parseInt(e.target.value) || 1
                    }))}
                    min="1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="reset_frequency">Réinitialisation</Label>
                  <Select
                    value={newDocumentData.reset_frequency}
                    onValueChange={(value) => setNewDocumentData(prev => ({
                      ...prev,
                      reset_frequency: value as any
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RESET_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                  Annuler
                </Button>
                <Button 
                  onClick={handleAddDocument}
                  disabled={!newDocumentData.document_type || !newDocumentData.prefix}
                >
                  Ajouter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Year-based Statistics */}
        {yearStats.length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h3 className="font-medium text-blue-900">Statistiques par année</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {yearStats.map((stat, index) => (
                <div key={index} className="bg-white p-3 rounded border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">
                      {getDocumentTypeLabel(stat.document_type)}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {stat.year}
                    </Badge>
                  </div>
                  <div className="mt-1 text-lg font-semibold text-blue-600">
                    {stat.count} document{stat.count > 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 text-xs text-blue-700 flex items-center gap-1">
              <Info className="h-3 w-3" />
              Les compteurs se réinitialisent automatiquement chaque année
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type de document</TableHead>
              <TableHead>Préfixe</TableHead>
              <TableHead>Format</TableHead>
              <TableHead>Prochain numéro</TableHead>
              <TableHead>Réinitialisation</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {numberings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Aucune séquence de numérotation configurée. Cliquez sur "Ajouter document" pour commencer.
                </TableCell>
              </TableRow>
            ) : (
              numberings.map((numbering) => (
                <TableRow key={numbering.id}>
                  <TableCell className="font-medium">
                    {getDocumentTypeLabel(numbering.document_type)}
                  </TableCell>
                  <TableCell>
                    {editingId === numbering.id ? (
                      <Input
                        value={formData.prefix || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, prefix: e.target.value }))}
                        className="w-32"
                      />
                    ) : (
                      numbering.prefix
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === numbering.id ? (
                      <Select
                        value={formData.format}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, format: value as any }))}
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FORMAT_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      FORMAT_OPTIONS.find(o => o.value === numbering.format)?.label
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === numbering.id ? (
                      <Input
                        type="number"
                        value={formData.next_number || 0}
                        onChange={(e) => setFormData(prev => ({ ...prev, next_number: parseInt(e.target.value) }))}
                        className="w-20"
                      />
                    ) : (
                      numbering.next_number
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === numbering.id ? (
                      <Select
                        value={formData.reset_frequency}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, reset_frequency: value as any }))}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RESET_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      RESET_OPTIONS.find(o => o.value === numbering.reset_frequency)?.label
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === numbering.id ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={handleSave}>
                          Enregistrer
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleCancel}>
                          Annuler
                        </Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => startEditing(numbering)}>
                        Modifier
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
