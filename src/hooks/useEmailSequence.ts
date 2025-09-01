import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export function useEmailSequence() {
  const { toast } = useToast();

  const sendWelcomeEmail = async (
    userId: string, 
    userEmail: string, 
    firstName: string, 
    organizationId: string
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-welcome-email', {
        body: {
          userId,
          userEmail,
          firstName,
          organizationId,
        },
      });

      if (error) {
        console.error('Error sending welcome email:', error);
        toast({
          title: 'Erreur',
          description: "Erreur lors de l'envoi de l'email de bienvenue",
          variant: 'destructive',
        });
        return { success: false, error };
      }

      console.log('Welcome email sent successfully:', data);
      
      if (data.message !== 'Email already sent') {
        toast({
          title: 'Email envoyé',
          description: 'Email de bienvenue envoyé avec succès !',
        });
      }

      return { success: true, data };
    } catch (error: any) {
      console.error('Error in sendWelcomeEmail:', error);
      toast({
        title: 'Erreur',
        description: "Erreur lors de l'envoi de l'email de bienvenue",
        variant: 'destructive',
      });
      return { success: false, error: error.message };
    }
  };

  const triggerTutorialEmails = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('send-tutorial-email');

      if (error) {
        console.error('Error triggering tutorial emails:', error);
        toast({
          title: 'Erreur',
          description: "Erreur lors du déclenchement des emails tutoriel",
          variant: 'destructive',
        });
        return { success: false, error };
      }

      console.log('Tutorial emails triggered:', data);
      toast({
        title: 'Emails envoyés',
        description: `${data.sentCount} emails tutoriel envoyés avec succès`,
      });

      return { success: true, data };
    } catch (error: any) {
      console.error('Error in triggerTutorialEmails:', error);
      toast({
        title: 'Erreur',
        description: "Erreur lors du déclenchement des emails tutoriel",
        variant: 'destructive',
      });
      return { success: false, error: error.message };
    }
  };

  const triggerDemoEmails = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('send-demo-email');

      if (error) {
        console.error('Error triggering demo emails:', error);
        toast({
          title: 'Erreur',
          description: "Erreur lors du déclenchement des emails démo",
          variant: 'destructive',
        });
        return { success: false, error };
      }

      console.log('Demo emails triggered:', data);
      toast({
        title: 'Emails envoyés',
        description: `${data.sentCount} emails démo envoyés avec succès`,
      });

      return { success: true, data };
    } catch (error: any) {
      console.error('Error in triggerDemoEmails:', error);
      toast({
        title: 'Erreur',
        description: "Erreur lors du déclenchement des emails démo",
        variant: 'destructive',
      });
      return { success: false, error: error.message };
    }
  };

  const getEmailLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('email_log')
        .select(`
          id,
          template,
          sent_at,
          email_address,
          subject,
          status,
          error_message
        `)
        .order('sent_at', { ascending: false });

      if (error) {
        console.error('Error fetching email logs:', error);
        return { success: false, error };
      }

      return { success: true, data };
    } catch (error: any) {
      console.error('Error in getEmailLogs:', error);
      return { success: false, error: error.message };
    }
  };

  return {
    sendWelcomeEmail,
    triggerTutorialEmails,
    triggerDemoEmails,
    getEmailLogs,
  };
}