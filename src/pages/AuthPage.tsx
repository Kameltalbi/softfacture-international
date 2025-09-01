
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff } from 'lucide-react';

const AuthPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Récupérer l'email depuis l'état de navigation si disponible
  const prefilledEmail = location.state?.email;
  const from = location.state?.from?.pathname || '/dashboard';
  const redirectTo = location.state?.redirectTo || from;
  const redirectMessage = location.state?.message;

  // Pré-remplir l'email si fourni
  useEffect(() => {
    if (prefilledEmail) {
      setEmail(prefilledEmail);
    }
  }, [prefilledEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn(email, password);

      if (result.error) {
        toast({
          title: "Erreur",
          description: result.error.message || "Une erreur est survenue",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Succès",
          description: "Connexion réussie !",
        });
        navigate(redirectTo);
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-white shadow-xl border-0">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto h-12 w-12 bg-gradient-to-r from-[#33a852] to-[#4284f3] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">SF</span>
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Connexion
            </CardTitle>
            <p className="text-gray-600">
              Accédez à votre tableau de bord
            </p>
          </CardHeader>
          
          <CardContent>
            {/* Message de redirection si présent */}
            {redirectMessage && (
              <div className="mb-4 p-3 bg-gradient-to-r from-[#33a852]/10 to-[#4284f3]/10 border border-[#33a852]/20 rounded-md">
                <p className="text-sm text-[#33a852]">{redirectMessage}</p>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11 focus:border-[#4284f3] focus:ring-[#4284f3]/20"
                  placeholder="votre@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mot de passe
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 pr-10 focus:border-[#4284f3] focus:ring-[#4284f3]/20"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#4284f3]"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-sm text-[#33a852] hover:text-[#33a852]/80"
                >
                  Mot de passe oublié ?
                </button>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#4284f3] to-[#4284f3]/90 hover:from-[#4284f3]/90 hover:to-[#4284f3]/80 text-white font-semibold h-11 shadow-lg shadow-[#4284f3]/25"
                disabled={loading}
              >
                {loading ? 'Chargement...' : 'Se connecter'}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-3">
              {/* Essai gratuit - redirection vers trial-signup */}
              <div>
                <button
                  type="button"
                  onClick={() => navigate('/trial-signup')}
                  className="text-[#33a852] hover:text-[#33a852]/80 font-medium"
                >
                  Créer un compte gratuit
                </button>
                <p className="text-xs text-[#33a852] mt-1">
                  ✓ Essai gratuit de 30 jours - Aucune carte bancaire requise
                </p>
              </div>
              
              <div className="text-sm text-gray-500">
                ou
              </div>
              
              <div>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="text-[#4284f3] hover:text-[#4284f3]/80 font-medium"
                >
                  Voir les plans payants
                </button>
              </div>
            </div>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-gray-500 hover:text-gray-700 text-sm"
              >
                ← Retour à l'accueil
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;
