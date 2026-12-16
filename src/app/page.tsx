import { Sparkles, UtensilsCrossed } from "lucide-react";
import { VotingForm } from "@/components/VotingForm";
import { DEFAULT_DESSERTS } from "@/lib/constants";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      {/* Encabezado festivo */}
      <header className="bg-gradient-to-b from-wine-dark via-wine to-wine-light text-white px-4 pt-7 pb-10 rounded-b-[2rem] shadow-lg relative overflow-hidden">
        <div className="max-w-lg mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-gold/40 text-gold-soft text-xs font-semibold tracking-wide mb-3">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            Novenas Navideñas de Oficina
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white flex items-center justify-center gap-2.5">
            <UtensilsCrossed className="w-7 h-7 text-gold shrink-0" />
            Dulce Novena
          </h1>
          <p className="mt-2 text-sm sm:text-base text-cream-soft/90 max-w-md mx-auto">
            Competencia culinaria de postres · 4 días de sabor, creatividad y
            espíritu navideño.
          </p>
        </div>
      </header>

      {/* Formulario mobile-first */}
      <main className="flex-1 px-4 -mt-5 relative z-20">
        <VotingForm initialDesserts={DEFAULT_DESSERTS} />
      </main>
    </div>
  );
}
