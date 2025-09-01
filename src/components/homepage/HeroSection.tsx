
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

export function HeroSection() {
  const navigate = useNavigate();

  return (
    <section className="py-20 bg-gradient-to-b from-white to-[#F7F9FA]">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-6">
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
                Votre facturation 
                <span className="text-[#4285f4]">simplifiée</span> et 
                <span className="text-[#34a853]">professionnelle</span>
              </h1>
              <p className="text-xl text-gray-600 leading-relaxed">
                Gagnez du temps, organisez vos documents, et améliorez votre image. 
                <span className="block mt-2 text-[#6A9C89] font-semibold">
                  Idéal pour artisans, indépendants, TPE et PME.
                </span>
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 justify-center sm:justify-start">
                <Button 
                  size="lg"
                  className="bg-[#34a853] hover:bg-[#2e7d32] text-white px-8 py-4 text-lg font-semibold"
                  onClick={() => navigate('/trial-signup')}
                >
                  Commencer gratuitement →
                </Button>
                <Button 
                  variant="outline"
                  size="lg"
                  className="border-[#4285f4] text-[#4285f4] hover:bg-[#4285f4] hover:text-white px-8 py-4 text-lg font-semibold"
                  onClick={() => navigate('/demo')}
                >
                  Voir la démo
                </Button>
              </div>
              <p className="text-sm text-gray-500 text-center sm:text-left">
                Essai gratuit de 30 jours - Aucune carte bancaire requise
              </p>
            </div>
          </div>
          
          <div className="lg:pl-8">
            <Card className="p-6 shadow-2xl bg-white rounded-2xl">
              <div className="aspect-video rounded-xl overflow-hidden">
                <img 
                  src="/lovable-uploads/108dc948-6d16-48e0-a8a1-7a6eb43fcb45.png" 
                  alt="Dashboard Soft Facture - Aperçu de l'interface" 
                  className="w-full h-full object-cover"
                />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
