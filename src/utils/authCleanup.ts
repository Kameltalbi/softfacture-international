/**
 * Utilities pour nettoyer l'état d'authentification et éviter les états de "limbo"
 */

export const cleanupAuthState = () => {
  try {
    // Supprimer les tokens d'authentification standard
    localStorage.removeItem('supabase.auth.token');
    
    // Supprimer toutes les clés Supabase auth du localStorage
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
        localStorage.removeItem(key);
      }
    });
    
    // Supprimer du sessionStorage si utilisé
    if (typeof sessionStorage !== 'undefined') {
      Object.keys(sessionStorage).forEach((key) => {
        if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
          sessionStorage.removeItem(key);
        }
      });
    }
    
    // Supprimer d'autres clés spécifiques à l'app si nécessaires
    localStorage.removeItem('trial-warning-dismissed');
    
    console.log('🧹 État d\'authentification nettoyé');
  } catch (error) {
    console.error('Erreur lors du nettoyage de l\'état d\'authentification:', error);
  }
};

/**
 * Force une déconnexion complète avec nettoyage d'état
 */
export const forceSignOut = async (supabaseClient: any) => {
  try {
    // 1. Nettoyer l'état local d'abord
    cleanupAuthState();
    
    // 2. Tentative de déconnexion globale
    try {
      await supabaseClient.auth.signOut({ scope: 'global' });
    } catch (signOutError) {
      // Continuer même si la déconnexion échoue
      console.warn('Déconnexion globale échouée, mais état local nettoyé:', signOutError);
    }
    
    // 3. Redirection forcée vers la page d'authentification
    window.location.href = '/auth';
  } catch (error) {
    console.error('Erreur lors de la déconnexion forcée:', error);
    // En cas d'erreur totale, rediriger quand même
    window.location.href = '/auth';
  }
};