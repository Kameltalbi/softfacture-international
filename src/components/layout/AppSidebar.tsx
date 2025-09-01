
import { 
  LayoutDashboard, 
  FileText, 
  ClipboardList, 
  Truck,
  Package, 
  Folders, 
  Warehouse, 
  UsersRound, 
  Receipt, 
  Settings2,
  BarChart3,
  Building2,
  CreditCard
} from 'lucide-react';
import { usePlanAccess } from '@/hooks/usePlanAccess';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';

interface AppSidebarProps {
  activeModule: string;
  onModuleChange: (module: string) => void;
}

const menuItems = [
  { 
    id: 'dashboard', 
    label: 'Dashboard', 
    icon: LayoutDashboard 
  },
  { 
    id: 'quotes', 
    label: 'Devis', 
    icon: ClipboardList 
  },
  { 
    id: 'invoices', 
    label: 'Factures', 
    icon: FileText 
  },
  { 
    id: 'delivery-notes', 
    label: 'Bons de livraison', 
    icon: Truck 
  },
  { 
    id: 'credits', 
    label: 'Avoirs', 
    icon: Receipt 
  },
  { 
    id: 'recouvrement', 
    label: 'Recouvrement', 
    icon: CreditCard 
  },
  { 
    id: 'clients', 
    label: 'Clients', 
    icon: UsersRound 
  },
  { 
    id: 'products', 
    label: 'Produits & Services', 
    icon: Package 
  },
  { 
    id: 'categories', 
    label: 'Catégories', 
    icon: Folders 
  },
  { 
    id: 'stock', 
    label: 'Gestion des stocks', 
    icon: Warehouse 
  },
  { 
    id: 'fournisseurs', 
    label: 'Fournisseurs', 
    icon: Building2 
  },
  { 
    id: 'bons-commande', 
    label: 'Bons de commande', 
    icon: Receipt 
  },
  { 
    id: 'reports', 
    label: 'Rapports', 
    icon: BarChart3 
  },
  { 
    id: 'settings', 
    label: 'Paramètres', 
    icon: Settings2 
  },
];

export function AppSidebar({ activeModule, onModuleChange }: AppSidebarProps) {
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';
  const { sidebarAccess } = usePlanAccess();

  return (
    <Sidebar collapsible="icon" className="border-r border-gray-200 bg-gradient-to-b from-slate-50 to-slate-100">
      <SidebarHeader className="border-b border-gray-200 px-6 py-4 bg-gradient-to-r from-[#33a852]/5 to-[#4284f3]/5">
        <div className="flex items-center justify-center">
          {!isCollapsed ? (
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-[#33a852] to-[#4284f3] rounded-full blur-lg opacity-20"></div>
              <img 
                src="/lovable-uploads/257fc436-0b10-4801-af4c-836ddfd1eeaa.png" 
                alt="Soft Facture Logo" 
                className="h-24 w-24 relative z-10"
              />
            </div>
          ) : (
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-[#33a852] to-[#4284f3] rounded-full blur-md opacity-20"></div>
              <img 
                src="/lovable-uploads/257fc436-0b10-4801-af4c-836ddfd1eeaa.png" 
                alt="Soft Facture Logo" 
                className="h-12 w-12 relative z-10"
              />
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 bg-gradient-to-b from-slate-50 to-slate-100">
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-xs font-medium text-slate-600 uppercase tracking-wider bg-gradient-to-r from-[#33a852] to-[#4284f3] bg-clip-text text-transparent">
            {!isCollapsed && 'Navigation'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-2">
              {menuItems.filter(item => sidebarAccess[item.id as keyof typeof sidebarAccess]).map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      onClick={() => onModuleChange(item.id)}
                      isActive={isActive}
                      tooltip={isCollapsed ? item.label : undefined}
                      className={`h-12 px-4 font-medium transition-all duration-300 rounded-xl border ${
                        isActive 
                          ? 'bg-gradient-to-r from-[#4284f3] to-[#4284f3]/90 text-white shadow-lg shadow-[#4284f3]/25 border-[#4284f3]/20 transform scale-105' 
                          : 'hover:bg-gradient-to-r hover:from-[#33a852]/10 hover:to-[#4284f3]/10 hover:border-[#33a852]/20 border-transparent hover:shadow-md hover:scale-102'
                      }`}
                    >
                      <Icon className={`h-5 w-5 stroke-[1.5px] ${
                        isActive ? 'text-white' : 'text-slate-600 group-hover:text-[#33a852]'
                      }`} />
                      {!isCollapsed && (
                        <span className={`transition-colors duration-300 ${
                          isActive ? 'text-white font-semibold' : 'text-slate-700 group-hover:text-slate-900'
                        }`}>
                          {item.label}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-gray-200 px-6 py-4 bg-gradient-to-r from-[#33a852]/5 to-[#4284f3]/5">
        {!isCollapsed && (
          <div className="text-center">
            <p className="text-xs text-slate-500 font-medium">Version 1.2.5</p>
            <p className="text-xs bg-gradient-to-r from-[#33a852] to-[#4284f3] bg-clip-text text-transparent font-semibold mt-1">© 2025 Soft Facture</p>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
