import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { TrialExpiredModal } from '@/components/trial/TrialExpiredModal';
import { useEffect } from 'react';
import { cleanupAuthState } from '@/utils/authCleanup';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading, organization, profile } = useAuth();
  const { isTrialExpired, loading: trialLoading } = useTrialStatus();
  const location = useLocation();

  // IMPORTANT: Tous les hooks doivent être appelés AVANT tout return conditionnel
  // Nettoyer l'état d'authentification corrompu si nécessaire
  useEffect(() => {
    // Si on a un état incohérent (pas d'utilisateur mais des tokens en local storage)
    const hasLocalTokens = Object.keys(localStorage).some(key => 
      key.startsWith('supabase.auth.') || key.includes('sb-')
    );
    
    if (!loading && !user && hasLocalTokens) {
      console.warn('⚠️ État d\'authentification incohérent détecté, nettoyage...');
      cleanupAuthState();
    }
  }, [user, loading]);

  // DEBUG: Logs pour diagnostiquer le problème du super admin
  console.log('🔍 ProtectedRoute DEBUG:', {
    user: !!user,
    loading,
    trialLoading,
    profileRole: profile?.role,
    isTrialExpired,
    organizationId: organization?.id
  });

  // PREMIER CHECK: BYPASS ABSOLU pour les superadmins - avant tout autre vérification
  if (profile?.role === 'superadmin') {
    console.log('✅ SUPERADMIN BYPASS ACTIVÉ - Accès complet accordé');
    return <>{children}</>;
  }

  if (loading || trialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A9C89] mx-auto mb-2"></div>
          <p className="text-gray-600 text-sm">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Rediriger vers /auth avec l'information de la page demandée
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Vérification supplémentaire: s'assurer qu'on a bien une organisation
  if (!organization && !loading) {
    console.warn('⚠️ Utilisateur connecté mais sans organisation');
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Si l'essai a expiré pour les utilisateurs normaux seulement
  if (isTrialExpired) {
    console.log('🚫 Essai expiré pour utilisateur normal');
    return <TrialExpiredModal />;
  }

  return <>{children}</>;
};