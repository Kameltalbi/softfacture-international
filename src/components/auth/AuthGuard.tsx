import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Composant de garde globale pour l'authentification
 * Vérifie et redirige automatiquement selon l'état d'authentification
 */
export const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading) {
      const isDashboardRoute = location.pathname.startsWith('/dashboard') || 
                              location.pathname.startsWith('/app') ||
                              location.pathname.startsWith('/reports');
      
      // Si on est sur une route protégée sans être connecté
      if (isDashboardRoute && !user) {
        console.log('🔒 Accès non autorisé détecté, redirection vers /auth');
        navigate('/auth', { 
          replace: true,
          state: { from: location }
        });
        return;
      }
      
      // Si on est connecté sur la page d'auth ou trial-signup, rediriger vers dashboard
      // MAIS permettre l'accès à reset-password même si connecté
      if (user && location.pathname !== '/reset-password') {
        if (location.pathname === '/auth' || location.pathname === '/trial-signup') {
          console.log('👤 Utilisateur déjà connecté, redirection vers /dashboard');
          navigate('/dashboard', { replace: true });
          return;
        }
      }
    }
  }, [user, loading, location.pathname, navigate]);

  return <>{children}</>;
};