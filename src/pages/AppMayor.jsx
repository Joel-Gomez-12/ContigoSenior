import { useState } from 'react'
import BottomNav   from '../components/mayor/BottomNav'
import TabHablar   from '../components/mayor/TabHablar'
import TabFamilia  from '../components/mayor/TabFamilia'
import TabAmigos   from '../components/mayor/TabAmigos'
import TabTuDia    from '../components/mayor/TabTuDia'

function DispositivoNoConfigurado() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-navyDark px-8 text-center">
      <div className="text-6xl mb-6">📱</div>
      <h2 className="font-serif text-[1.8rem] font-bold text-cream leading-tight mb-3">
        Este dispositivo no está configurado
      </h2>
      <p className="text-cream/70 text-base leading-relaxed max-w-xs">
        Pide a un familiar que abra el enlace de configuración en este dispositivo para que
        María pueda llamarte.
      </p>
    </div>
  )
}

export default function AppMayor() {
  const [activeTab, setActiveTab] = useState('hablar')
  const mayorId = localStorage.getItem('mayor_id')

  // Sin mayor_id el dispositivo no está preparado: mostramos aviso amable
  if (!mayorId) return <DispositivoNoConfigurado />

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
