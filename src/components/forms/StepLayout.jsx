import { ChevronLeft } from 'lucide-react'

export default function StepLayout({
  etiqueta      = 'Para la familia',
  titulo,
  descripcion,
  stepIndex,
  totalSteps,
  onBack,
  onNext,
  nextLabel     = 'Siguiente',
  nextDisabled  = false,
  isLoading     = false,
  error         = null,
  children,
}) {
  const progress = ((stepIndex + 1) / totalSteps) * 100

  return (
    <div className="flex flex-col min-h-screen">
      {/* ── Cabecera ─────────────────────────────────────────────── */}
      <header className="bg-navyDark px-6 pt-10 pb-5 text-white shrink-0">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-2">
          {etiqueta}
        </p>
        <h1 className="font-serif text-[1.75rem] font-bold text-cream leading-tight">
          {titulo}
        </h1>
        {descripcion && (
          <p className="text-sm text-cream/65 mt-1 leading-snug">{descripcion}</p>
        )}

        {/* Barra de progreso */}
        <div className="mt-4 h-[3px] bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-gold rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[10px] text-cream/45 text-right mt-1">
          {stepIndex + 1} de {totalSteps}
        </p>
      </header>

      {/* ── Contenido del paso ───────────────────────────────────── */}
      <div className="flex-1 bg-cream overflow-y-auto px-5 py-6">
        {children}
      </div>

      {/* ── Navegación ───────────────────────────────────────────── */}
      <div className="bg-cream px-5 pt-3 pb-6 border-t border-gray-100 space-y-2 shrink-0">
        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3">
            <p className="text-sm text-red-600 leading-snug">{error}</p>
          </div>
        )}

        <button
          onClick={onNext}
          disabled={nextDisabled || isLoading}
          className="w-full bg-gold text-navy font-bold text-lg py-4 rounded-2xl active:opacity-75 disabled:opacity-40 transition"
        >
          {isLoading ? 'Guardando…' : nextLabel}
        </button>

        {stepIndex > 0 && (
          <button
            onClick={onBack}
            className="w-full flex items-center justify-center gap-1 text-sm text-inkSoft py-2"
          >
            <ChevronLeft size={16} />
            Atrás
          </button>
        )}
      </div>
    </div>
  )
}
