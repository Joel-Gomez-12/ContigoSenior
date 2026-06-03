import { useState, useEffect } from 'react'
import { supabase, leerStatsMayor } from '../../lib/supabaseClient'

const DAYS_ES   = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado']
const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto',
                   'septiembre','octubre','noviembre','diciembre']

function todayLabel() {
  const d = new Date()
  return `${DAYS_ES[d.getDay()]} · ${d.getDate()} de ${MONTHS_ES[d.getMonth()]}`
}

export default function TabTuDia({ mayorId }) {
  const [stats,   setStats]   = useState({ charlas_hoy: 0, dias_seguidos: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!supabase) { setLoading(false); return }
      try {
        const data = await leerStatsMayor(mayorId)
        setStats(data)
      } catch {
        // mantener defaults a cero
      }
      setLoading(false)
    }
    load()
  }, [mayorId])

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-navy px-6 pt-10 pb-7 text-white">
        <p className="text-[11px] font-semibold tracking-[0.18em] opacity-60 uppercase capitalize">
          {todayLabel()}
        </p>
        <h1 className="font-serif text-[2rem] font-bold mt-1 leading-tight">Tu día</h1>
        <p className="text-sm opacity-75 mt-1">Cosas tranquilas, a tu propio ritmo.</p>
      </header>

      <div className="flex-1 bg-cream px-4 py-4 overflow-y-auto">
        {/* Estadísticas reales */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-white rounded-2xl py-5 flex flex-col items-center gap-1">
            <span className={`font-serif text-4xl font-bold text-navy transition-opacity ${loading ? 'opacity-30' : ''}`}>
              {loading ? '–' : stats.charlas_hoy}
            </span>
            <span className="text-[11px] font-semibold text-inkSoft tracking-widest uppercase">
              Charlas de hoy
            </span>
          </div>
          <div className="bg-white rounded-2xl py-5 flex flex-col items-center gap-1">
            <span className={`font-serif text-4xl font-bold text-navy transition-opacity ${loading ? 'opacity-30' : ''}`}>
              {loading ? '–' : stats.dias_seguidos}
            </span>
            <span className="text-[11px] font-semibold text-inkSoft tracking-widest uppercase">
              Días seguidos
            </span>
          </div>
        </div>

        {/* Rutinas — próximamente */}
        <div className="bg-white rounded-2xl p-6 flex flex-col items-center text-center">
          <div className="text-4xl mb-3">📋</div>
          <p className="font-serif text-lg text-navy font-semibold mb-2">
            Tus rutinas del día
          </p>
          <p className="text-sm text-inkSoft leading-snug max-w-[240px]">
            Aquí aparecerán las tareas y recordatorios que configure tu cuidador.
          </p>
        </div>
      </div>
    </div>
  )
}
