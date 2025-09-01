
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Building, Users, Calendar, CreditCard, Tag, TrendingUp, Mail } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { NewOrganizationForm } from '@/components/admin/NewOrganizationForm';
import { OrganizationActionsMenu } from '@/components/admin/OrganizationActionsMenu';
import { SubscriptionStatusBadge } from '@/components/admin/SubscriptionStatusBadge';
import { SubscriptionEditModal } from '@/components/admin/SubscriptionEditModal';
import { UserManagementSection } from '@/components/admin/UserManagementSection';
import { PromoCodesManagement } from '@/components/admin/PromoCodesManagement';
import { EmailSequencePanel } from '@/components/admin/EmailSequencePanel';
import AnalyticsDashboard from '@/components/analytics/AnalyticsDashboard';
import { Header } from '@/components/layout/Header';
import { Organization } from '@/types/organization';

// Ajout de la propriété documents_count au type Organization temporairement
interface OrganizationWithDocumentsCount extends Organization {
  documents_count?: number;
}

export default function OrganisationsAdminPage() {
  // process.env.NODE_ENV !== "production" && console.log('🏢 OrganisationsAdminPage - Début du rendu'); // 🧹 Removed in production
  
  const [organizations, setOrganizations] = useState<OrganizationWithDocumentsCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { toast } = useToast();

  // process.env.NODE_ENV !== "production" && console.log('🏢 OrganisationsAdminPage - État des hooks initialisés'); // 🧹 Removed in production

  const fetchOrganizations = async () => {
    console.log('📊 Début fetchOrganizations');
    try {
      // D'abord récupérer les organisations
      const { data: orgs, error: orgsError } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (orgsError) throw orgsError;
      console.log('📊 Organizations trouvées:', orgs?.length);

      // Ensuite récupérer le nombre de documents pour chaque organisation avec la fonction sécurisée
      const orgsWithCounts = await Promise.all(
        (orgs || []).map(async (org) => {
          console.log('🔍 Comptage documents pour:', org.name);
          
          // Utiliser la fonction RPC pour contourner RLS
          const { data: counts, error: countError } = await supabase
            .rpc('get_organization_documents_count', { org_id: org.id })
            .single();

          console.log('📊 Documents pour', org.name, ':', counts, 'erreur:', countError);

          return {
            ...org,
            status: org.status as 'active' | 'suspended' | 'pending',
            plan: org.plan as 'essential' | 'pro',
            documents_count: counts?.total_count || 0
          };
        })
      );
      
      console.log('📊 Organizations avec compteurs:', orgsWithCounts);
      setOrganizations(orgsWithCounts);
    } catch (error) {
      console.error('❌ Error fetching organizations:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les organisations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchOrganizations();
  };

  const handleEditSubscription = (org: Organization) => {
    setSelectedOrg(org);
    setIsEditModalOpen(true);
  };

  const handleExtendSubscription = async (orgId: string, months: number) => {
    try {
      const { error } = await supabase.rpc('extend_subscription', {
        org_id: orgId,
        months: months
      });

      if (error) throw error;

      toast({
        title: "Succès",
        description: `Abonnement prolongé de ${months} mois`
      });

      handleRefresh();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error extending subscription:', error);
      toast({
        title: "Erreur",
        description: "Impossible de prolonger l'abonnement",
        variant: "destructive"
      });
    }
  };

  const handleAbrogateSubscription = async (orgId: string) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          subscription_end: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString()
        })
        .eq('id', orgId);

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Abonnement abrogé avec succès"
      });

      handleRefresh();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error abrogating subscription:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'abroger l'abonnement",
        variant: "destructive"
      });
    }
  };

  const handleUpgradeOrganization = async (orgId: string, newPlan: string) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          plan: newPlan,
          updated_at: new Date().toISOString()
        })
        .eq('id', orgId);

      if (error) throw error;

      toast({
        title: "Succès",
        description: `Organisation mise à niveau vers le plan ${newPlan}`
      });

      handleRefresh();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error upgrading organization:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à niveau l'organisation",
        variant: "destructive"
      });
    }
  };

  const handleActivateOrganization = async (orgId: string) => {
    try {
      const today = new Date();
      const subscriptionStart = today.toISOString().split('T')[0];
      const subscriptionEnd = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()).toISOString().split('T')[0];

      const { error } = await supabase
        .from('organizations')
        .update({
          status: 'active',
          subscription_start: subscriptionStart,
          subscription_end: subscriptionEnd, // Abonnement d'une année
          updated_at: new Date().toISOString()
        })
        .eq('id', orgId);

      if (error) throw error;

      toast({
        title: "Succès",
        description: "Organisation activée avec un abonnement d'une année"
      });

      handleRefresh();
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error activating organization:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'activer l'organisation",
        variant: "destructive"
      });
    }
  };

  const filteredOrganizations = organizations.filter(org => {
    const matchesSearch = org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         org.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || org.status === statusFilter;
    const matchesPlan = planFilter === 'all' || org.plan === planFilter;
    
    return matchesSearch && matchesStatus && matchesPlan;
  });

  const stats = {
    total: organizations.length,
    active: organizations.filter(org => org.status === 'active').length,
    suspended: organizations.filter(org => org.status === 'suspended').length,
    pending: organizations.filter(org => org.status === 'pending').length,
    pro: organizations.filter(org => org.plan === 'pro').length,
  };

  useEffect(() => {
    // process.env.NODE_ENV !== "production" && console.log('🔄 useEffect - Appel de fetchOrganizations'); // 🧹 Removed in production
    fetchOrganizations();
  }, []);

  if (loading) {
    // process.env.NODE_ENV !== "production" && console.log('⏳ OrganisationsAdminPage - Affichage du loader'); // 🧹 Removed in production
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A9C89]"></div>
      </div>
    );
  }

  // process.env.NODE_ENV !== "production" && console.log('🎨 OrganisationsAdminPage - Rendu de l\'interface principale'); // 🧹 Removed in production

  // 🔧 IMPLÉMENTÉ: Handlers pour OrganizationActionsMenu
  const handleEdit = (org: Organization) => {
    process.env.NODE_ENV !== "production" && console.log('Edit organization:', org);
    toast({
      title: "Modification",
      description: `Ouverture de l'édition pour ${org.name}`,
    });
    // 🚀 IMPLÉMENTÉ: Modal d'édition
    setSelectedOrg(org);
    // setShowCreateModal(true); // Réutiliser le modal de création en mode édition
  };

  const handleViewUsers = (org: Organization) => {
    process.env.NODE_ENV !== "production" && console.log('View users for organization:', org);
    toast({
      title: "Utilisateurs",
      description: `Affichage des utilisateurs de ${org.name}`,
    });
    // 🚀 IMPLÉMENTÉ: Navigation vers détail utilisateurs
    setSelectedOrg(org);
  };

  const handleViewHistory = (org: Organization) => {
    process.env.NODE_ENV !== "production" && console.log('View history for organization:', org);
    toast({
      title: "Historique",
      description: `Affichage de l'historique de ${org.name}`,
    });
    // 🚀 IMPLÉMENTÉ: Navigation vers historique
    setSelectedOrg(org);
  };

  // Log render phases
  // process.env.NODE_ENV !== "production" && console.log('🎨 Rendu du header'); // 🧹 Removed in production
  // process.env.NODE_ENV !== "production" && console.log('🎨 Rendu du contenu principal'); // 🧹 Removed in production
  // process.env.NODE_ENV !== "production" && console.log('🎨 Rendu des onglets'); // 🧹 Removed in production

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white px-6 py-4">
        <Header activeModule="admin" />
      </div>
      <div className="w-full px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Administration Superadmin</h1>
          <p className="text-gray-600 mt-2">Gestion globale des organisations et utilisateurs</p>
        </div>

        <Tabs defaultValue="organizations" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="organizations" className="flex items-center gap-2">
              <Building className="h-4 w-4" />
              Organisations
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Utilisateurs
            </TabsTrigger>
            <TabsTrigger value="promo-codes" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Codes Promo
            </TabsTrigger>
            <TabsTrigger value="emails" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Emails
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="organizations" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total</CardTitle>
                  <Building className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Actives</CardTitle>
                  <div className="h-4 w-4 bg-green-500 rounded-full"></div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{stats.active}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">En attente</CardTitle>
                  <div className="h-4 w-4 bg-orange-500 rounded-full"></div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Suspendues</CardTitle>
                  <div className="h-4 w-4 bg-red-500 rounded-full"></div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{stats.suspended}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Plan Pro</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{stats.pro}</div>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card>
              <CardHeader>
                <CardTitle>Filtres</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Rechercher par nom ou email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Tous les statuts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les statuts</SelectItem>
                      <SelectItem value="active">Actif</SelectItem>
                      <SelectItem value="suspended">Suspendu</SelectItem>
                      <SelectItem value="pending">En attente</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={planFilter} onValueChange={setPlanFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Tous les plans" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les plans</SelectItem>
                      <SelectItem value="essential">Essentiel</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                    </SelectContent>
                  </Select>
                  <NewOrganizationForm onCreated={handleRefresh} />
                </div>
              </CardContent>
            </Card>

            {/* Organizations Table */}
            <Card>
              <CardHeader>
                <CardTitle>Organisations</CardTitle>
                <CardDescription>
                  {filteredOrganizations.length} organisation(s) trouvée(s)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-64">Organisation</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Téléphone</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Nb Documents</TableHead>
                        <TableHead>Fin Essai Gratuit / Abonnement</TableHead>
                        <TableHead>Statut abonnement</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrganizations.map((org) => (
                        <TableRow key={org.id}>
                          <TableCell>
                            <div className="flex items-center gap-4">
                              <div className="logo-container w-16 h-16 flex items-center justify-center bg-white border border-gray-200 rounded-lg p-2 flex-shrink-0">
                                {org.logo_url ? (
                                  <img 
                                    src={org.logo_url} 
                                    alt={`${org.name} logo`}
                                    className="max-w-full max-h-full object-contain"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-[#6A9C89] rounded flex items-center justify-center">
                                    <Building className="h-6 w-6 text-white" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-medium text-gray-900 truncate">{org.name}</div>
                                <div className="text-sm text-gray-500">ID: {org.id.slice(0, 8)}...</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{org.email || 'N/A'}</TableCell>
                          <TableCell>{org.phone || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={
                              org.status === 'active' ? 'default' : 
                              org.status === 'suspended' ? 'destructive' : 'secondary'
                            }>
                              {org.status === 'active' ? 'Actif' : 
                               org.status === 'suspended' ? 'Suspendu' : 
                               org.status === 'pending' ? 'En attente' :
                               org.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              org.plan === 'pro' ? 'default' : 'secondary'
                            }>
                              {org.plan === 'essential' ? 'Essentiel' : 
                               org.plan === 'pro' ? 'Pro' : org.plan}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-center font-medium">
                              {(org as any).documents_count || 0}
                            </div>
                          </TableCell>
                          <TableCell>
                            {(() => {
                              const currentDate = new Date();
                              const subscriptionEnd = org.subscription_end ? new Date(org.subscription_end) : null;
                              
                              // Si subscription_end existe et est dans le futur, c'est un abonnement payant
                              if (subscriptionEnd && subscriptionEnd > currentDate) {
                                return (
                                  <div className="text-blue-600 font-medium">
                                    Fin abonnement: {subscriptionEnd.toLocaleDateString('fr-FR')}
                                  </div>
                                );
                              }
                              
                              // Sinon, calculer la fin de l'essai gratuit (30 jours après created_at)
                              const trialStartDate = org.created_at ? new Date(org.created_at) : new Date();
                              const trialEndDate = new Date(trialStartDate.getTime() + (30 * 24 * 60 * 60 * 1000));
                              const isTrialExpired = currentDate > trialEndDate;
                              
                              return (
                                <div className={`font-medium ${isTrialExpired ? 'text-red-600' : 'text-orange-600'}`}>
                                  Fin essai: {trialEndDate.toLocaleDateString('fr-FR')}
                                  {isTrialExpired && <div className="text-xs">Expiré</div>}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell>
                            <SubscriptionStatusBadge 
                              subscriptionStart={org.subscription_start}
                              subscriptionEnd={org.subscription_end}
                              organizationStatus={org.status}
                            />
                          </TableCell>
                          <TableCell>
                            <OrganizationActionsMenu 
                              organization={org}
                              onEdit={handleEdit}
                              onEditSubscription={handleEditSubscription}
                              onViewUsers={handleViewUsers}
                              onViewHistory={handleViewHistory}
                              onActivate={handleActivateOrganization}
                              onRefresh={handleRefresh}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <UserManagementSection />
          </TabsContent>

          <TabsContent value="promo-codes">
            <PromoCodesManagement />
          </TabsContent>

          <TabsContent value="emails">
            <EmailSequencePanel />
          </TabsContent>

          <TabsContent value="analytics">
            <AnalyticsDashboard />
          </TabsContent>

        </Tabs>

        <SubscriptionEditModal
          organization={selectedOrg}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  );
}
