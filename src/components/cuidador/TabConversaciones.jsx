import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabaseClient'

const DAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

const MOOD = {
  animada:    { emoji: '😊', color: '#4ade80' },
  tranquila:  { emoji: '😌', color: '#38bdf8' },
  nostálgica: { emoji: '🌙', color: '#a78bfa' },
  nostalgica: { emoji: '🌙', color: '#a78bfa' },
  triste:     { emoji: '💙', color: '#94a3b8' },
  irritable:  { emoji: '⚡', color: '#fb923c' },
}

function diaLabel(ts) {
  const d    = new Date(ts)
  const hoy  = new Date()
  const ayer = new Date()
  ayer.setDate(hoy.getDate() - 1)
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  if (d.toDateString() === hoy.toDateString())  return `Hoy, ${hora}`
  if (d.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`
  return `${DAYS_ES[d.getDay()]}, ${hora}`
}

function groupByWeek(convs) {
  const now           = new Date()
  const startOfWeek   = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  const startLastWeek = new Date(startOfWeek)
  startLastWeek.setDate(startLastWeek.getDate() - 7)

  const estasSemana  = []
  const semanaPasada = []
  const anterior     = []

  for (const c of convs) {
    const d = new Date(c.iniciada_en)
    if (d >= startOfWeek)   estasSemana.push(c)
    else if (d >= startLastWeek) semanaPasada.push(c)
    else                    anterior.push(c)
  }
  return { estasSemana, semanaPasada, anterior }
}

function countThisMonth(convs) {
  const now = new Date()
  return convs.filter((c) => {
    const d = new Date(c.iniciada_en)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
}

function ConvCard({ conv }) {
  const mood     = conv.estado_animo ? MOOD[conv.estado_animo] : null
  const dotColor = mood ? mood.color : '#d1d5db'

  return (
    <div className="bg-white rounded-2xl px-4 py-4 flex gap-3">
      <div className="pt-1.5 shrink-0">
        <span className="block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-ink text-sm leading-tight">{diaLabel(conv.iniciada_en)}</p>
        {conv.resumen && (
          <p className="text-xs text-inkSoft mt-1 leading-snug line-clamp-2">{conv.resumen}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
        {conv.duracion_min > 0 && (
          <span className="text-xs font-semibold text-inkSoft whitespace-nowrap">
            {conv.duracion_min} min
          </span>
        )}
        {mood && (
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ backgroundColor: `${mood.color}22`, color: mood.color }}
          >
            {mood.emoji}
          </span>
        )}
      </div>
    </div>
  )
}

function Seccion({ titulo, convs }) {
  if (!convs.length) return null
  return (
    <div className="mb-4">
      <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase mb-2 px-1">
        {titulo}
      </p>
      <div className="space-y-2">
        {convs.map((c) => <ConvCard key={c.id} conv={c} />)}
      </div>
    </div>
  )
}

export default function TabConversaciones({ mayorId, user }) {
  const [convs,       setConvs]       = useState([])
  const [mayorNombre, setMayorNombre] = useState('')
  const [loading,     setLoading]     = useState(true)

  const cuidadorNombre = (() => {
    const b = user?.email?.split('@')[0] ?? ''
    return b ? b.charAt(0).toUpperCase() + b.slice(1) : 'Cuidador'
  })()

  useEffect(() => {
    async function load() {
      if (!mayorId || !supabase) { setLoading(false); return }
      try {
        const [rNombre, rHistorial] = await Promise.all([
          supabase.rpc('leer_nombre_mayor',             { p_mayor_id: mayorId }),
          supabase.rpc('leer_historial_conversaciones', { p_mayor_id: mayorId }),
        ])
        setMayorNombre(rNombre.data ?? '')
        setConvs(rHistorial.data ?? [])
      } catch {}
      setLoading(false)
    }
    load()
  }, [mayorId])

  const { estasSemana, semanaPasada, anterior } = groupByWeek(convs)
  const countMes = countThisMonth(convs)

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0 relative">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-1">
          Historial
        </p>
        <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">
          Conversaciones
        </h1>
        <p className="text-sm text-cream/60 mt-0.5">
          {cuidadorNombre}{mayorNombre ? ` y ${mayorNombre}` : ''} · Este mes
        </p>
        {countMes > 0 && (
          <div className="absolute top-10 right-5 w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
            <span className="text-sm font-bold text-white">{countMes}</span>
          </div>
        )}
      </header>

      <div className="flex-1 bg-cream px-4 py-5 pb-6 overflow-y-auto">
        {loading && (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-200 rounded-2xl" />)}
          </div>
        )}

        {!loading && convs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="text-5xl mb-4">💬</div>
            <p className="font-serif text-xl text-navy font-semibold mb-2">
              Sin conversaciones aún
            </p>
            <p className="text-sm text-inkSoft leading-snug">
              Las conversaciones de María con el mayor aparecerán aquí.
            </p>
          </div>
        )}

        {!loading && convs.length > 0 && (
          <>
            <Seccion titulo="Esta semana"   convs={estasSemana} />
            <Seccion titulo="Semana pasada" convs={semanaPasada} />
            <Seccion titulo="Anterior"      convs={anterior} />
          </>
        )}
      </div>
    </div>
  )
}
