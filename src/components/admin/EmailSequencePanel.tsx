import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mail, Send, Users, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useEmailSequence } from '@/hooks/useEmailSequence';
import { useAuth } from '@/hooks/useAuth';

interface EmailLog {
  id: string;
  template: string;
  sent_at: string;
  email_address: string;
  subject: string;
  status: string;
  error_message?: string;
}

export function EmailSequencePanel() {
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(false);
  const { triggerTutorialEmails, triggerDemoEmails, getEmailLogs } = useEmailSequence();
  const { profile } = useAuth();

  // Only allow superadmins to access this panel
  if (profile?.role !== 'superadmin') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Séquence d'emails
          </CardTitle>
          <CardDescription>
            Accès réservé aux super-administrateurs
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const loadEmailLogs = async () => {
    setLoading(true);
    const result = await getEmailLogs();
    if (result.success) {
      setEmailLogs(result.data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEmailLogs();
  }, []);

  const handleTriggerTutorial = async () => {
    setLoading(true);
    await triggerTutorialEmails();
    await loadEmailLogs();
    setLoading(false);
  };

  const handleTriggerDemo = async () => {
    setLoading(true);
    await triggerDemoEmails();
    await loadEmailLogs();
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Envoyé</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Échec</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getTemplateBadge = (template: string) => {
    switch (template) {
      case 'welcome':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Bienvenue</Badge>;
      case 'tutorial':
        return <Badge variant="default" className="bg-green-100 text-green-800">Tutoriel</Badge>;
      case 'demo':
        return <Badge variant="default" className="bg-orange-100 text-orange-800">Démo</Badge>;
      default:
        return <Badge variant="secondary">{template}</Badge>;
    }
  };

  const groupedLogs = emailLogs.reduce((acc, log) => {
    if (!acc[log.template]) {
      acc[log.template] = [];
    }
    acc[log.template].push(log);
    return acc;
  }, {} as Record<string, EmailLog[]>);

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Séquence d'emails SoftFacture
          </CardTitle>
          <CardDescription>
            Gestion des emails automatiques pour les nouveaux utilisateurs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-600" />
                  Email de bienvenue
                </CardTitle>
                <CardDescription className="text-xs">
                  Envoyé automatiquement à l'inscription (J0)
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="text-2xl font-bold text-blue-600">
                  {groupedLogs.welcome?.length || 0}
                </div>
                <p className="text-xs text-gray-600">emails envoyés</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Send className="h-4 w-4 text-green-600" />
                  Email tutoriel
                </CardTitle>
                <CardDescription className="text-xs">
                  J+2 après inscription
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="text-2xl font-bold text-green-600">
                  {groupedLogs.tutorial?.length || 0}
                </div>
                <p className="text-xs text-gray-600">emails envoyés</p>
                <Button 
                  size="sm" 
                  onClick={handleTriggerTutorial}
                  disabled={loading}
                  className="w-full mt-2"
                >
                  Déclencher maintenant
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Users className="h-4 w-4 text-orange-600" />
                  Email démo
                </CardTitle>
                <CardDescription className="text-xs">
                  J+5 après inscription
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="text-2xl font-bold text-orange-600">
                  {groupedLogs.demo?.length || 0}
                </div>
                <p className="text-xs text-gray-600">emails envoyés</p>
                <Button 
                  size="sm" 
                  onClick={handleTriggerDemo}
                  disabled={loading}
                  className="w-full mt-2"
                >
                  Déclencher maintenant
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Email Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Historique des envois
          </CardTitle>
          <CardDescription>
            Logs des emails envoyés récemment
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-gray-600">Chargement...</p>
            </div>
          ) : emailLogs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Aucun email envoyé pour le moment
            </div>
          ) : (
            <div className="space-y-4">
              {emailLogs.slice(0, 20).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    {getTemplateBadge(log.template)}
                    <div>
                      <p className="font-medium text-sm">{log.subject}</p>
                      <p className="text-xs text-gray-600">{log.email_address}</p>
                      {log.error_message && (
                        <p className="text-xs text-red-600 mt-1">{log.error_message}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(log.status)}
                    <span className="text-xs text-gray-500">
                      {new Date(log.sent_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}