import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Eye, EyeOff, CheckCircle } from 'lucide-react';

const ResetPasswordPage = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isValidToken, setIsValidToken] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Vérifier si nous avons les paramètres nécessaires dans l'URL
    const access_token = searchParams.get('access_token');
    const refresh_token = searchParams.get('refresh_token');
    const type = searchParams.get('type');

    if (access_token && refresh_token && type === 'recovery') {
      // Définir la session avec les tokens de récupération
      supabase.auth.setSession({
        access_token,
        refresh_token,
      }).then(({ error }) => {
        if (error) {
          toast({
            title: "Lien invalide",
            description: "Ce lien de réinitialisation est invalide ou a expiré",
            variant: "destructive",
          });
          navigate('/forgot-password');
        } else {
          setIsValidToken(true);
        }
      });
    } else {
      toast({
        title: "Lien invalide",
        description: "Ce lien de réinitialisation est invalide ou a expiré",
        variant: "destructive",
      });
      navigate('/forgot-password');
    }
  }, [searchParams, navigate, toast]);

  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    
    return {
      isValid: minLength && hasUpperCase && hasLowerCase && hasNumbers,
      errors: {
        minLength,
        hasUpperCase,
        hasLowerCase,
        hasNumbers,
      }
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Validation du mot de passe
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      toast({
        title: "Mot de passe invalide",
        description: "Le mot de passe doit respecter tous les critères de sécurité",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    // Vérification de la confirmation
    if (password !== confirmPassword) {
      toast({
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        toast({
          title: "Erreur",
          description: error.message || "Une erreur est survenue",
          variant: "destructive",
        });
      } else {
        setResetComplete(true);
        toast({
          title: "Succès",
          description: "Votre mot de passe a été réinitialisé avec succès",
        });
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

  if (!isValidToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-600">Vérification du lien en cours...</p>
        </div>
      </div>
    );
  }

  if (resetComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="bg-white shadow-xl">
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle className="text-2xl font-bold text-gray-900">
                Mot de passe réinitialisé !
              </CardTitle>
              <p className="text-gray-600">
                Votre mot de passe a été réinitialisé avec succès
              </p>
            </CardHeader>
            
            <CardContent>
              <Button
                onClick={() => navigate('/auth')}
                className="w-full bg-[#6A9C89] hover:bg-[#5A8A75] text-white font-semibold h-11"
              >
                Se connecter avec le nouveau mot de passe
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const passwordValidation = validatePassword(password);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-white shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto h-12 w-12 bg-[#6A9C89] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">SF</span>
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Nouveau mot de passe
            </CardTitle>
            <p className="text-gray-600">
              Choisissez un nouveau mot de passe sécurisé
            </p>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                
                {/* Critères de validation du mot de passe */}
                {password && (
                  <div className="mt-2 space-y-1">
                    <div className={`flex items-center text-xs ${passwordValidation.errors.minLength ? 'text-green-600' : 'text-red-600'}`}>
                      <span className="mr-1">{passwordValidation.errors.minLength ? '✓' : '✗'}</span>
                      Au moins 8 caractères
                    </div>
                    <div className={`flex items-center text-xs ${passwordValidation.errors.hasUpperCase ? 'text-green-600' : 'text-red-600'}`}>
                      <span className="mr-1">{passwordValidation.errors.hasUpperCase ? '✓' : '✗'}</span>
                      Une lettre majuscule
                    </div>
                    <div className={`flex items-center text-xs ${passwordValidation.errors.hasLowerCase ? 'text-green-600' : 'text-red-600'}`}>
                      <span className="mr-1">{passwordValidation.errors.hasLowerCase ? '✓' : '✗'}</span>
                      Une lettre minuscule
                    </div>
                    <div className={`flex items-center text-xs ${passwordValidation.errors.hasNumbers ? 'text-green-600' : 'text-red-600'}`}>
                      <span className="mr-1">{passwordValidation.errors.hasNumbers ? '✓' : '✗'}</span>
                      Un chiffre
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="h-11 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    Les mots de passe ne correspondent pas
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-[#6A9C89] hover:bg-[#5A8A75] text-white font-semibold h-11"
                disabled={loading || !passwordValidation.isValid || password !== confirmPassword}
              >
                {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPasswordPage;