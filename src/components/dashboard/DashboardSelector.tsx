
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { Header } from '@/components/layout/Header';
import { Dashboard } from '@/components/modules/Dashboard';
import { Products } from '@/components/modules/Products';
import Categories from '@/components/modules/Categories';
import Clients from '@/components/modules/Clients';
import Invoices from '@/pages/Invoices';
import Quotes from '@/pages/Quotes';
import DeliveryNotes from '@/pages/DeliveryNotes';
import Stock from '@/pages/Stock';
import Settings from '@/pages/Settings';
import Reports from '@/pages/Reports';
import Fournisseurs from '@/pages/Fournisseurs';
import { CurrencyProvider } from '@/contexts/CurrencyContext';
import Avoirs from '@/pages/Avoirs';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import BonsCommandePage from '@/pages/BonsCommandePage';
import OrganisationsAdminPage from '@/pages/OrganisationsAdminPage';
import Recouvrement from '@/pages/Recouvrement';
import { useDocumentationPopup } from '@/hooks/useDocumentationPopup';
import { DocumentationPopup } from '@/components/modals/DocumentationPopup';
import { PremiumUpgradeBanner } from '@/components/trial/PremiumUpgradeBanner';
import { Navigate } from 'react-router-dom';

export const DashboardSelector = () => {
  const { profile, user, loading } = useAuth();
  const [activeModule, setActiveModule] = useState('dashboard');
  const { showPopup, dismissPopup } = useDocumentationPopup();


  // 🧹 Logs de débogage (development only)
  if (process.env.NODE_ENV !== 'production') {
    process.env.NODE_ENV !== "production" && console.log('🔍 DashboardSelector - État complet:', {
      loading,
      userExists: !!user,
      profileExists: !!profile,
      role: profile?.role,
      isSuperadmin: profile?.role === 'superadmin'
    });
  }

  // Si on est encore en train de charger, afficher un loader
  if (loading) {
    process.env.NODE_ENV !== 'production' && console.log('⏳ Affichage du loader (encore en chargement)');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A9C89]"></div>
      </div>
    );
  }

  // Si l'utilisateur est superadmin, rediriger vers le dashboard admin
  if (profile?.role === 'superadmin') {
    process.env.NODE_ENV !== 'production' && console.log('🔥 SUPERADMIN DÉTECTÉ - Redirection vers AdminDashboard');
    return <Navigate to="/admin" replace />;
  }

  process.env.NODE_ENV !== 'production' && console.log('👤 Utilisateur standard - Affichage du dashboard normal');

  // Pour les utilisateurs normaux, afficher le dashboard complet avec sidebar
  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <Dashboard />;
      case 'invoices':
        return <Invoices />;
      case 'quotes':
        return <Quotes />;
      case 'delivery-notes':
        return <DeliveryNotes />;
      case 'bons-commande':
        return <BonsCommandePage />;
      case 'products':
        return <Products />;
      case 'categories':
        return <Categories />;
      case 'stock':
        return <Stock />;
      case 'clients':
        return <Clients />;
      case 'fournisseurs':
        return <Fournisseurs />;
      case 'credits':
        return <Avoirs />;
      case 'recouvrement':
        return <Recouvrement />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <CurrencyProvider>
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar activeModule={activeModule} onModuleChange={setActiveModule} />
          <SidebarInset>
            <PremiumUpgradeBanner />
            <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
              <SidebarTrigger className="-ml-1" />
              <div className="flex-1">
                <Header activeModule={activeModule} />
              </div>
            </header>
            <main className="flex-1 overflow-y-auto p-4">
              {renderModule()}
            </main>
          </SidebarInset>
        </div>
        
        {/* Documentation Popup */}
        <DocumentationPopup 
          isOpen={showPopup} 
          onClose={dismissPopup} 
        />
      </SidebarProvider>
    </CurrencyProvider>
  );
};
