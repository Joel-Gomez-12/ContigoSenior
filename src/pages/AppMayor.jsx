import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav   from '../components/mayor/BottomNav'
import TabHablar   from '../components/mayor/TabHablar'
import TabFamilia  from '../components/mayor/TabFamilia'
import TabAmigos   from '../components/mayor/TabAmigos'
import TabTuDia    from '../components/mayor/TabTuDia'

function LandingPage() {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col min-h-screen bg-navyDark px-8">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 rounded-3xl bg-gold/20 flex items-center justify-center mb-6 shadow-lg">
          <span className="text-4xl">🌸</span>
        </div>
        <h1 className="font-serif text-[2.6rem] font-bold text-cream leading-tight mb-3">
          Contigo<br />Senior
        </h1>
        <p className="text-cream/60 text-base leading-relaxed max-w-[260px]">
          Compañía inteligente y cercana para personas mayores y sus familias.
        </p>
      </div>

      {/* Acciones */}
      <div className="pb-14 space-y-3">
        {/* CTA principal: cuidador */}
        <button
          onClick={() => navigate('/login')}
          className="w-full py-4 rounded-2xl bg-gold text-navy text-base font-bold active:opacity-80 transition shadow-md"
        >
          Acceder como cuidador
        </button>

        {/* Info para el mayor */}
        <div className="bg-white/8 rounded-2xl px-5 py-4 text-center">
          <p className="text-cream/50 text-[13px] leading-snug">
            ¿Eres el mayor?<br />
            Pide a tu familiar el <span className="text-gold font-semibold">enlace de configuración</span> para que María pueda acompañarte.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function AppMayor() {
  const [activeTab, setActiveTab] = useState('hablar')
  const mayorId = localStorage.getItem('mayor_id')

  // Sin mayor_id el dispositivo no está preparado: mostramos aviso amable
  if (!mayorId) return <LandingPage />

  return (
    // relative necesario para que los modales de Familia/Amigos se posicionen dentro del contenedor
    <div className="relative flex flex-col h-screen overflow-hidden">
      <main className="flex-1 overflow-hidden relative">
        {activeTab === 'hablar'  && <TabHablar />}
        {activeTab === 'familia' && <TabFamilia mayorId={mayorId} />}
        {activeTab === 'amigos'  && <TabAmigos />}
        {activeTab === 'tudia'   && <TabTuDia mayorId={mayorId} />}
      </main>
      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  )
}
