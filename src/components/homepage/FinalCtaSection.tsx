
import { Button } from '@/components/ui/button';

export function FinalCtaSection() {
  return (
    <section className="py-20 bg-gradient-to-r from-[#34a853] to-[#4285f4] text-white">
      <div className="container mx-auto px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-8">
          <h2 className="text-3xl md:text-4xl font-bold leading-tight">
            Rejoignez les pros qui gagnent du temps chaque jour
          </h2>
          <p className="text-xl opacity-90">
            Une solution <span className="text-white font-bold">simplifiée et professionnelle</span> pour votre facturation
          </p>
          <div className="space-y-6">
            <Button 
              size="lg"
              className="bg-white text-[#34a853] hover:bg-gray-100 px-12 py-4 text-lg font-semibold"
              onClick={() => window.location.href = '/auth'}
            >
              Commencer gratuitement
            </Button>
            <p className="text-sm opacity-75 mt-2">
              Essai gratuit de 30 jours - Aucune carte bancaire requise
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
