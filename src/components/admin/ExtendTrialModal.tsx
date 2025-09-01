import { useState } from 'react';
import { Calendar, CalendarPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Organization } from '@/types/organization';

interface ExtendTrialModalProps {
  organization: Organization | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefresh: () => void;
}

export function ExtendTrialModal({ organization, open, onOpenChange, onRefresh }: ExtendTrialModalProps) {
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization || !endDate) return;

    setLoading(true);
    try {
      // Calculer la date de début d'essai (30 jours avant la nouvelle date de fin)
      const trialEndDate = new Date(endDate);
      const trialStartDate = new Date(trialEndDate);
      trialStartDate.setDate(trialStartDate.getDate() - 30);

      // Mettre à jour l'organisation avec les nouvelles dates d'essai
      const { error } = await supabase
        .from('organizations')
        .update({
          created_at: trialStartDate.toISOString(),
          subscription_start: trialStartDate.toISOString().split('T')[0],
          subscription_end: endDate,
          updated_at: new Date().toISOString()
        })
        .eq('id', organization.id);

      if (error) throw error;

      // Logger l'action
      await supabase
        .from('organization_history')
        .insert({
          organization_id: organization.id,
          action: 'trial_extended',
          details: {
            new_trial_end: endDate,
            extended_by: 'superadmin'
          },
          performed_by: (await supabase.auth.getUser()).data.user?.id
        });

      toast({
        title: "Succès",
        description: `Essai gratuit prolongé jusqu'au ${new Date(endDate).toLocaleDateString()}`
      });

      onRefresh();
      onOpenChange(false);
      setEndDate('');
    } catch (error) {
      console.error('Error extending trial:', error);
      toast({
        title: "Erreur",
        description: "Impossible de prolonger l'essai gratuit",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setEndDate('');
  };

  // Calculer la date minimale (aujourd'hui + 1 jour)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateString = minDate.toISOString().split('T')[0];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5" />
            Prolonger l'essai gratuit
          </DialogTitle>
          <DialogDescription>
            Définir une nouvelle date de fin d'essai gratuit pour {organization?.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="endDate">Nouvelle date de fin d'essai</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={minDateString}
              required
            />
            <p className="text-sm text-muted-foreground">
              L'essai gratuit sera automatiquement recalculé sur 30 jours à partir de cette date.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading || !endDate}>
              {loading ? 'Extension...' : 'Prolonger l\'essai'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}