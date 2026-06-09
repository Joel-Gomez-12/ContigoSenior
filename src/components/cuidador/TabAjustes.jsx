import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, User, Check } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { supabase, leerCirculo } from '../../lib/supabaseClient'

function usePersistedToggle(key, defaultVal = true) {
  const [val, setVal] = useState(() => {
    const s = localStorage.getItem(key)
    return s !== null ? s === 'true' : defaultVal
  })
  const toggle = () => setVal((v) => {
    const next = !v
    localStorage.setItem(key, String(next))
    return next
  })
  return [val, toggle]
}

function SectionLabel({ title }) {
  return (
    <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase mb-2 px-1">
      {title}
    </p>
  )
}

function Card({ children }) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-50">
      {children}
    </div>
  )
}

function IconBox({ emoji, bg }) {
  return (
    <div
      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-[17px]"
      style={{ backgroundColor: bg }}
    >
      {emoji}
    </div>
  )
}

function RowLink({ emoji, bg, label, value, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-gray-50 transition"
    >
      <IconBox emoji={emoji} bg={bg} />
      <span className="flex-1 text-sm text-ink text-left leading-tight">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        {value != null && <span className="text-sm text-inkSoft">{value}</span>}
        <ChevronRight size={15} className="text-gray-300" />
      </div>
    </button>
  )
}

function RowToggle({ emoji, bg, label, checked, onToggle }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <IconBox emoji={emoji} bg={bg} />
      <span className="flex-1 text-sm text-ink leading-tight">{label}</span>
      <button
        onClick={onToggle}
        aria-label={label}
        className="shrink-0 rounded-full transition-colors"
        style={{
          width: 48, height: 26,
          backgroundColor: checked ? '#14b8a6' : '#d1d5db',
          position: 'relative',
        }}
      >
        <span
          className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform"
          style={{ transform: checked ? 'translateX(24px)' : 'translateX(2px)' }}
        />
      </button>
    </div>
  )
}

export default function TabAjustes({ mayorId: mayorIdProp, onNavigate }) {
  const navigate          = useNavigate()
  const { user, signOut } = useAuth()
  const [copied,          setCopied]        = useState(false)
  const [inviteUrl,       setInviteUrl]     = useState(null)
  const [mayorNombre,     setMayorNombre]   = useState('')
  const [mayorVoz,        setMayorVoz]      = useState('')
  const [personasCount,   setPersonasCount] = useState(0)

  const [notifResumen,   toggleResumen]   = usePersistedToggle('notif_resumen')
  const [notifAnimo,     toggleAnimo]     = usePersistedToggle('notif_animo')
  const [notifSilencio,  toggleSilencio]  = usePersistedToggle('notif_silencio')

  const mayorId = mayorIdProp ?? localStorage.getItem('mayor_id') ?? ''

  useEffect(() => {
    async function load() {
      if (!mayorId || !supabase) return
      // Cargamos nombre y círculo (RPCs que sabemos que existen)
      try {
        const [rNombre, circulo] = await Promise.all([
          supabase.rpc('leer_nombre_mayor', { p_mayor_id: mayorId }),
          leerCirculo(mayorId),
        ])
        setMayorNombre(rNombre.data ?? '')
        setPersonasCount((circulo ?? []).length)
      } catch {}
      // leer_datos_mayor puede no existir aún — intentamos por separado
      try {
        const rDatos = await supabase.rpc('leer_datos_mayor', { p_mayor_id: mayorId })
        const voz = rDatos?.data?.[0]?.voz ?? ''
        setMayorVoz(voz ? voz.charAt(0).toUpperCase() + voz.slice(1) : 'Cálida')
      } catch {
        setMayorVoz('Cálida')
      }
    }
    load()
  }, [mayorId])

  const handleLogout = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const handleCopyInvite = async () => {
    if (!mayorId) return
    const url = `${window.location.origin}/invite?id=${mayorId}`
    setInviteUrl(url)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // clipboard blocked — el usuario ve el enlace en el modal y lo copia manualmente
    }
  }

  const sectionIA = mayorNombre ? `${mayorNombre} · IA Compañera` : 'IA Compañera'

  return (
    <div className="flex flex-col min-h-full relative">

      {/* Header */}
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0 relative">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-1">
          Configuración
        </p>
        <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">Ajustes</h1>
        <div className="absolute top-10 right-5 w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
          <User size={18} className="text-white" />
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 bg-cream px-4 py-5 pb-8 overflow-y-auto space-y-5">

        {/* ── IA COMPAÑERA ── */}
        <div>
          <SectionLabel title={sectionIA} />
          <Card>
            <RowLink emoji="🎙️" bg="#f3f4f6" label="Voz de María"          value={mayorVoz} />
            <RowLink emoji="⚡"  bg="#fef3c7" label="Velocidad del habla"  value="Normal" />
            <RowLink emoji="🔄"  bg="#dbeafe" label="Conversaciones al día" value="2" />
            <RowLink emoji="⏱️" bg="#f3f4f6" label="Horario preferido"    value="11:00 · 18:00" />
          </Card>
        </div>

        {/* ── NOTIFICACIONES ── */}
        <div>
          <SectionLabel title="Notificaciones" />
          <Card>
            <RowToggle emoji="📊" bg="#d1fae5" label="Resumen diario"   checked={notifResumen}  onToggle={toggleResumen} />
            <RowToggle emoji="🚨" bg="#fee2e2" label="Alertas de ánimo" checked={notifAnimo}    onToggle={toggleAnimo} />
            <RowToggle emoji="🔕" bg="#fee2e2" label="Sin conversación" checked={notifSilencio} onToggle={toggleSilencio} />
          </Card>
        </div>

        {/* ── PERSONAS ── */}
        <div>
          <SectionLabel title="Personas" />
          <Card>
            <RowLink
              emoji="👥" bg="#ffedd5"
              label="Gestionar familia y amigos"
              value={personasCount > 0 ? String(personasCount) : undefined}
              onClick={() => onNavigate?.('personas')}
            />
            <RowLink
              emoji="🔗" bg="#f3f4f6"
              label="Enlace de invitación"
              value={copied ? '✓' : undefined}
              onClick={handleCopyInvite}
            />
          </Card>
        </div>

        {/* ── PRIVACIDAD Y DATOS ── */}
        <div>
          <SectionLabel title="Privacidad y datos" />
          <Card>
            <RowLink emoji="🔒" bg="#ffedd5" label="Política de privacidad" />
            <RowLink emoji="🗑️" bg="#f3f4f6" label="Eliminar mis datos" />
            <RowLink emoji="📤" bg="#dbeafe" label="Exportar conversaciones" />
          </Card>
        </div>

        {/* ── CERRAR SESIÓN ── */}
        <button
          onClick={handleLogout}
          className="w-full py-3.5 rounded-2xl border border-gray-200 bg-white text-sm font-semibold text-ink active:opacity-70 transition"
        >
          Cerrar sesión
        </button>

      </div>

      {/* ── Modal enlace de invitación ── */}
      {inviteUrl && (
        <div
          className="absolute inset-0 bg-black/50 flex items-end z-50"
          onClick={() => { setInviteUrl(null); setCopied(false) }}
        >
          <div
            className="w-full bg-white rounded-t-3xl px-6 pt-5 pb-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />

            <h3 className="font-serif text-xl text-navy font-semibold mb-1">
              Enlace de invitación
            </h3>
            <p className="text-sm text-inkSoft mb-4">
              Comparte este enlace con el mayor para configurar su dispositivo.
            </p>

            {/* URL visible — se puede seleccionar y copiar manualmente */}
            <div className="bg-cream rounded-2xl px-4 py-3.5 mb-4 break-all select-all">
              <p className="text-[13px] text-ink font-mono leading-relaxed">{inviteUrl}</p>
            </div>

            {/* Botón copiar + confirmación inline */}
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(inviteUrl)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 3000)
                } catch {}
              }}
              className={`w-full py-4 rounded-2xl text-sm font-bold mb-3 active:opacity-75 transition flex items-center justify-center gap-2 ${
                copied ? 'bg-teal-500 text-white' : 'bg-navy text-cream'
              }`}
            >
              {copied ? <><Check size={16} /> ¡Enlace copiado!</> : 'Copiar enlace'}
            </button>

            <button
              onClick={() => { setInviteUrl(null); setCopied(false) }}
              className="w-full py-3 rounded-2xl border border-gray-200 text-sm font-semibold text-inkSoft active:opacity-70 transition"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
