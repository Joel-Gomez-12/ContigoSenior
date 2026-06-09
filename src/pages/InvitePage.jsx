import { useSearchParams, useNavigate } from 'react-router-dom'

export default function InvitePage() {
  const [searchParams] = useSearchParams()
  const navigate       = useNavigate()
  const id             = searchParams.get('id')

  if (!id) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-cream px-8 text-center">
        <div className="text-5xl mb-4">🔗</div>
        <h2 className="font-serif text-xl text-navy font-bold mb-2">Enlace no válido</h2>
        <p className="text-sm text-inkSoft leading-snug">
          Pide a tu familiar que te envíe de nuevo el enlace de invitación.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-navyDark px-6">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center text-center pt-16 pb-8">
        <div className="w-20 h-20 rounded-3xl bg-gold/20 flex items-center justify-center mb-6 shadow-lg">
          <span className="text-4xl">🌸</span>
        </div>
        <h1 className="font-serif text-[2.2rem] font-bold text-cream leading-tight mb-3">
          Bienvenido/a a<br />Contigo Senior
        </h1>
        <p className="text-cream/60 text-base leading-relaxed max-w-[260px]">
          Has recibido una invitación. Dinos quién eres para guiarte al sitio correcto.
        </p>
      </div>

      {/* Opciones */}
      <div className="pb-14 space-y-3">
        {/* Opción: familiar o amigo */}
        <button
          onClick={() => navigate(`/familia/amigos?ref=${id}`)}
          className="w-full bg-gold text-navy rounded-2xl px-5 py-5 text-left active:opacity-80 transition shadow-md"
        >
          <p className="text-base font-bold leading-tight mb-1">Soy familiar o amigo/a</p>
          <p className="text-[13px] text-navy/70 leading-snug">
            Quiero compartir mis recuerdos para que María hable de mí con cariño.
          </p>
        </button>

        {/* Opción: configurar dispositivo del mayor */}
        <button
          onClick={() => navigate(`/setup?id=${id}`)}
          className="w-full bg-white/10 text-cream rounded-2xl px-5 py-5 text-left active:opacity-80 transition"
        >
          <p className="text-base font-bold leading-tight mb-1">Estoy configurando el dispositivo</p>
          <p className="text-[13px] text-cream/60 leading-snug">
            Voy a instalar la app en el móvil o tablet de la persona mayor.
          </p>
        </button>
      </div>
    </div>
  )
}
