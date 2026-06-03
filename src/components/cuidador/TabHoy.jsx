import { useState, useEffect } from 'react'
import { Bell } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

// ── Constantes ────────────────────────────────────────────────────────────────

const MOOD = {
  animada:    { emoji: '😊', label: 'Animada',     color: '#4ade80', height: 48, textClass: 'text-green-700'  },
  tranquila:  { emoji: '😌', label: 'Tranquila',   color: '#38bdf8', height: 36, textClass: 'text-sky-700'    },
  nostálgica: { emoji: '🌙', label: 'Nostálgica',  color: '#a78bfa', height: 24, textClass: 'text-violet-700' },
  nostalgica: { emoji: '🌙', label: 'Nostálgica',  color: '#a78bfa', height: 24, textClass: 'text-violet-700' },
  triste:     { emoji: '💙', label: 'Algo triste', color: '#94a3b8', height: 16, textClass: 'text-slate-500'  },
  irritable:  { emoji: '⚡', label: 'Irritable',   color: '#fb923c', height: 28, textClass: 'text-orange-700' },
}

const DAY_INITIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S']

// ── Helpers ───────────────────────────────────────────────────────────────────

function tiempoDelDia() {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

function diaLabel() {
  const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  return `${DAYS[new Date().getDay()]} · ${tiempoDelDia()}`
}

function nombreDeEmail(email) {
  if (!email) return ''
  const b = email.split('@')[0]
  return b.charAt(0).toUpperCase() + b.slice(1)
}

function last7Days() {
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push({
      iso:     d.toISOString().split('T')[0],
      label:   DAY_INITIAL[d.getDay()],
      isToday: i === 0,
    })
  }
  return days
}

function formatHora(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

// ── Gráfica semanal de ánimo ──────────────────────────────────────────────────

function GraficoAnimo({ semana }) {
  const days    = last7Days()
  const moodMap = Object.fromEntries((semana || []).map(r => [r.fecha, r.estado_animo]))

  return (
    <div className="flex items-end justify-between gap-1.5" style={{ height: 56 }}>
      {days.map((d) => {
        const mood = moodMap[d.iso]
        const m    = mood ? MOOD[mood] : null
        return (
          <div key={d.iso} className="flex flex-col items-center gap-1 flex-1">
            <div
              className="w-full rounded-t-sm"
              style={{
                height:          `${m ? m.height : 8}px`,
                backgroundColor: m ? m.color : '#e5e7eb',
                opacity:         d.isToday ? 1 : 0.55,
              }}
            />
            <span
              className="text-[9px] font-bold"
              style={{ color: d.isToday ? '#233852' : '#6f7278' }}
            >
              {d.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function TendenciaLabel({ semana }) {
  const vals = (semana || []).map(r => MOOD[r.estado_animo]?.height ?? 0).filter(Boolean)
  if (vals.length < 2) return null
  const mid      = Math.floor(vals.length / 2)
  const reciente = vals.slice(mid).reduce((a, b) => a + b, 0) / (vals.length - mid)
  const anterior = vals.slice(0, mid).reduce((a, b) => a + b, 0) / mid
  const diff     = reciente - anterior
  if (diff >  5) return <span className="text-[11px] text-green-700 bg-green-50  px-2 py-0.5 rounded-full font-semibold">Mejorando ↑</span>
  if (diff < -5) return <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-semibold">Bajando ↓</span>
  return               <span className="text-[11px] text-sky-700   bg-sky-50    px-2 py-0.5 rounded-full font-semibold">Estable →</span>
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function TabHoy({ mayorId, user, alertas = [], onNavigate }) {
  const [mayorNombre, setMayorNombre] = useState('')
  const [resumen,     setResumen]     = useState(null)
  const [ultimaFrase, setUltimaFrase] = useState(null)
  const [semana,      setSemana]      = useState([])
  const [ultimaConvo, setUltimaConvo] = useState(null)
  const [circulo,     setCirculo]     = useState([])
  const [loading,     setLoading]     = useState(true)

  const nombre       = nombreDeEmail(user?.email)
  const nPendientes  = alertas.filter(a => !a.atendida).length
  const avisosTop    = alertas.filter(a => !a.atendida).slice(0, 3)
  const mood         = resumen?.estado_animo ? MOOD[resumen.estado_animo] : null

  useEffect(() => {
    if (!mayorId || !supabase) { setLoading(false); return }
    const hoy = new Date().toISOString().split('T')[0]

    Promise.all([
      supabase.rpc('leer_nombre_mayor',                 { p_mayor_id: mayorId }),
      supabase.rpc('leer_resumen_diario',               { p_mayor_id: mayorId, p_fecha: hoy }),
      supabase.rpc('leer_ultima_frase_maria',           { p_mayor_id: mayorId }),
      supabase.rpc('leer_resumenes_semana',             { p_mayor_id: mayorId }),
      supabase.rpc('leer_ultima_conversacion_cuidador', { p_mayor_id: mayorId }),
      supabase.rpc('leer_circulo',                      { p_mayor_id: mayorId }),
    ])
      .then(([rNombre, rResumen, rFrase, rSemana, rConvo, rCirculo]) => {
        setMayorNombre(rNombre.data        ?? '')
        setResumen(    rResumen.data?.[0]  ?? null)
        setUltimaFrase(rFrase.data         ?? null)
        setSemana(     rSemana.data        ?? [])
        setUltimaConvo(rConvo.data?.[0]    ?? null)
        setCirculo(    rCirculo.data       ?? [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [mayorId])

  return (
    <div className="flex flex-col min-h-full">

      {/* Cabecera */}
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold tracking-[0.18em] text-gold/70 uppercase mb-0.5">
              {diaLabel()}
            </p>
            <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">
              Hola{nombre ? `, ${nombre}` : ''} 👋
            </h1>
            <p className="text-sm text-cream/60 mt-1 leading-snug">
              {loading
                ? 'Cargando…'
                : mayorNombre
                  ? `${mayorNombre} ${mood ? `está ${mood.label.toLowerCase()}` : 'espera tu visita'}. Mira el resumen.`
                  : 'Configura el mayor desde Ajustes.'}
            </p>
          </div>
          <button
            onClick={() => onNavigate?.('alertas')}
            className="relative ml-4 mt-1 p-2.5 rounded-full bg-white/10 active:bg-white/20 shrink-0"
          >
            <Bell size={20} className="text-cream" />
            {nPendientes > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-gold rounded-full text-[9px] font-bold text-navy flex items-center justify-center">
                {nPendientes}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Contenido */}
      <div className="flex-1 bg-cream overflow-y-auto">
        <div className="px-4 py-4 space-y-4 pb-28">

          {/* Skeleton */}
          {loading && (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 bg-gray-200 rounded-2xl" />
              <div className="h-28 bg-gray-200 rounded-2xl" />
              <div className="h-24 bg-gray-200 rounded-2xl" />
              <div className="h-16 bg-gray-200 rounded-2xl" />
            </div>
          )}

          {!loading && (
            <>
              {/* ── Quote de María ── */}
              {ultimaFrase && (
                <div className="bg-navyDark rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-gold/20 flex items-center justify-center text-xs">🤖</div>
                    <p className="text-[10px] font-bold text-gold tracking-[0.18em] uppercase">
                      {nombre || 'Cuidador'} · IA Compañera
                    </p>
                  </div>
                  <p className="text-sm text-cream/85 leading-relaxed italic">
                    "{ultimaFrase.length > 130 ? ultimaFrase.slice(0, 130) + '…' : ultimaFrase}"
                  </p>
                </div>
              )}

              {/* ── Estado de ánimo + gráfica ── */}
              <div className="bg-white rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[2.2rem] leading-none">{mood?.emoji ?? '😶'}</span>
                    <div>
                      <p className={`font-serif text-xl font-bold leading-tight ${mood?.textClass ?? 'text-inkSoft'}`}>
                        {mood?.label ?? 'Sin datos hoy'}
                      </p>
                      <p className="text-xs text-inkSoft">Tendencia esta semana</p>
                    </div>
                  </div>
                  <TendenciaLabel semana={semana} />
                </div>
                <GraficoAnimo semana={semana} />
              </div>

              {/* ── Última conversación ── */}
              {ultimaConvo && (
                <div className="bg-white rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-bold text-inkSoft tracking-[0.18em] uppercase">
                      Última conversación
                    </p>
                    <button onClick={() => onNavigate?.('conversaciones')} className="text-[11px] text-gold font-semibold">Ver todo</button>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-[#456b90]/15 flex items-center justify-center shrink-0">
                      <span className="text-base">🌸</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {nombre || 'Cuidador'} ↔ {mayorNombre || 'Mayor'}
                      </p>
                      <p className="text-xs text-inkSoft">
                        Hoy, {formatHora(ultimaConvo.iniciada_en)}
                        {ultimaConvo.duracion_min != null && ultimaConvo.duracion_min > 0
                          ? ` · ${ultimaConvo.duracion_min} minutos`
                          : ''}
                      </p>
                    </div>
                  </div>
                  {ultimaConvo.resumen && (
                    <p className="text-sm text-ink leading-relaxed line-clamp-3">
                      {ultimaConvo.resumen}
                    </p>
                  )}
                  {ultimaConvo.estado_animo && MOOD[ultimaConvo.estado_animo] && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="text-[11px] bg-gray-100 text-inkSoft px-2.5 py-1 rounded-full">
                        {MOOD[ultimaConvo.estado_animo].emoji} {MOOD[ultimaConvo.estado_animo].label}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* ── Avisos ── */}
              {avisosTop.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2 px-1">
                    <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase">
                      Avisos
                    </p>
                    {nPendientes > avisosTop.length && (
                      <button
                        onClick={() => onNavigate?.('alertas')}
                        className="text-[11px] text-gold font-semibold"
                      >
                        Ver todos ({nPendientes})
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {avisosTop.map((a) => {
                      const isUrgente = a.nivel === 'urgente'
                      return (
                        <div
                          key={a.id}
                          className={`rounded-2xl px-4 py-3.5 flex items-start gap-3 border ${
                            isUrgente
                              ? 'bg-amber-50 border-amber-100'
                              : 'bg-white border-gray-100'
                          }`}
                        >
                          <span className="text-xl mt-0.5 shrink-0">
                            {isUrgente ? '🔑' : '💬'}
                          </span>
                          <div className="min-w-0">
                            <p className={`text-sm font-semibold leading-tight ${isUrgente ? 'text-amber-800' : 'text-ink'}`}>
                              {a.categoria}
                            </p>
                            <p className="text-xs text-inkSoft leading-snug mt-0.5 line-clamp-2">
                              {a.detalle}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ── Formularios de contexto ── */}
              {circulo.length > 0 && (() => {
                const total      = circulo.length
                const conEmail   = circulo.filter(p => p.email).length
                const pct        = Math.round((conEmail / total) * 100)
                return (
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase mb-2 px-1">
                      Formularios de contexto
                    </p>
                    <div className="bg-white rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-semibold text-ink text-sm">Familiares y amigos</p>
                        <p className="text-sm font-bold text-inkSoft">{conEmail} / {total}</p>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                        <div
                          className="bg-green-400 h-2 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-inkSoft mb-3">
                        {conEmail} de {total} personas{' '}
                        {conEmail === total ? 'tienen contacto registrado.' : 'tienen contacto registrado.'}
                      </p>
                      <button
                        onClick={() => onNavigate?.('personas')}
                        className="w-full py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-ink active:opacity-70"
                      >
                        Gestionar círculo
                      </button>
                    </div>
                  </div>
                )
              })()}

              {/* ── Accesos rápidos ── */}
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase mb-2 px-1">
                  Accesos rápidos
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: 'Conversaciones',
                      sub:   'Historial de charlas',
                      icon:  '💬',
                      tab:   'conversaciones',
                    },
                    {
                      label: 'Personas',
                      sub:   'Ver círculo de apoyo',
                      icon:  '👥',
                      tab:   'personas',
                    },
                    {
                      label: 'Ajustes',
                      sub:   'Plan y enlace de acceso',
                      icon:  '⚙️',
                      tab:   'ajustes',
                    },
                    {
                      label: 'Informe',
                      sub:   'Resumen mensual',
                      icon:  '📊',
                      tab:   null,
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      onClick={() => item.tab && onNavigate?.(item.tab)}
                      className={`bg-white rounded-2xl p-4 text-left transition active:opacity-70 ${!item.tab ? 'opacity-50 cursor-default' : ''}`}
                    >
                      <span className="text-2xl">{item.icon}</span>
                      <p className="font-semibold text-ink text-sm mt-2 leading-tight">{item.label}</p>
                      <p className="text-xs text-inkSoft mt-0.5">{item.sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
