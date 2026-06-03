import { Activity, Heart, Users, Bell, Check } from 'lucide-react'
import { useAlertas } from '../../hooks/useAlertas'

const CATEGORIA = {
  salud:     { Icon: Activity, color: 'text-red-500',    bg: 'bg-red-50' },
  emocional: { Icon: Heart,    color: 'text-violet-500', bg: 'bg-violet-50' },
  familia:   { Icon: Users,    color: 'text-sky-500',    bg: 'bg-sky-50' },
  otro:      { Icon: Bell,     color: 'text-gray-400',   bg: 'bg-gray-50' },
}

function timeAgo(dateString) {
  const diff    = Date.now() - new Date(dateString).getTime()
  const minutes = Math.floor(diff / 60_000)
  const hours   = Math.floor(minutes / 60)
  const days    = Math.floor(hours / 24)
  if (days  > 0) return `hace ${days} día${days  > 1 ? 's' : ''}`
  if (hours > 0) return `hace ${hours} hora${hours > 1 ? 's' : ''}`
  if (minutes > 0) return `hace ${minutes} min`
  return 'ahora mismo'
}

function AlertaCard({ alerta, onAtendida }) {
  const cat   = CATEGORIA[alerta.categoria] ?? CATEGORIA.otro
  const { Icon } = cat
  const urgente  = alerta.nivel === 'urgente'

  return (
    <div className={`bg-white rounded-2xl p-4 flex gap-3 ${alerta.atendida ? 'opacity-50' : ''}`}>
      {/* Indicador de nivel */}
      <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
        <span className={`w-2.5 h-2.5 rounded-full ${urgente ? 'bg-red-500' : 'bg-amber-400'}`} />
      </div>

      {/* Icono de categoría */}
      <div className={`w-10 h-10 rounded-xl ${cat.bg} flex items-center justify-center shrink-0`}>
        <Icon size={18} className={cat.color} />
      </div>

      {/* Contenido */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
            urgente
              ? 'bg-red-100 text-red-600'
              : 'bg-amber-100 text-amber-700'
          }`}>
            {urgente ? 'Urgente' : 'Seguimiento'}
          </span>
          <span className="text-[11px] text-inkSoft">{timeAgo(alerta.created_at)}</span>
        </div>
        <p className="text-sm text-ink leading-snug">{alerta.detalle}</p>

        {!alerta.atendida && (
          <button
            onClick={() => onAtendida(alerta.id)}
            className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-navy bg-navy/8 px-3 py-1.5 rounded-full active:opacity-70 transition"
          >
            <Check size={12} strokeWidth={3} />
            Marcar como atendida
          </button>
        )}

        {alerta.atendida && (
          <p className="mt-1.5 text-xs text-green-600 flex items-center gap-1">
            <Check size={12} strokeWidth={3} /> Atendida
          </p>
        )}
      </div>
    </div>
  )
}

export default function TabAlertas({ mayorId }) {
  const { alertas, loading, marcarAtendida } = useAlertas(mayorId)

  const pendientes = alertas.filter((a) => !a.atendida)
  const atendidas  = alertas.filter((a) =>  a.atendida)

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-1">
          Panel Cuidador
        </p>
        <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">Alertas</h1>
        {!loading && pendientes.length > 0 && (
          <p className="text-sm text-cream/60 mt-0.5">
            {pendientes.length} pendiente{pendientes.length > 1 ? 's' : ''}
          </p>
        )}
      </header>

      <div className="flex-1 bg-cream px-4 py-5 overflow-y-auto space-y-5">
        {loading && (
          <div className="space-y-3 animate-pulse">
            {[1,2].map((i) => <div key={i} className="h-28 bg-gray-200 rounded-2xl" />)}
          </div>
        )}

        {!loading && pendientes.length === 0 && atendidas.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="text-5xl mb-4">✅</div>
            <p className="font-serif text-xl text-navy font-semibold mb-2">
              Todo tranquilo
            </p>
            <p className="text-sm text-inkSoft">
              Sin alertas pendientes. Cuando María detecte algo importante, aparecerá aquí.
            </p>
          </div>
        )}

        {!loading && pendientes.length > 0 && (
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-inkSoft uppercase mb-2 px-1">
              Pendientes
            </p>
            <div className="space-y-2">
              {pendientes.map((a) => (
                <AlertaCard key={a.id} alerta={a} onAtendida={marcarAtendida} />
              ))}
            </div>
          </div>
        )}

        {!loading && atendidas.length > 0 && (
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-inkSoft uppercase mb-2 px-1">
              Atendidas
            </p>
            <div className="space-y-2">
              {atendidas.map((a) => (
                <AlertaCard key={a.id} alerta={a} onAtendida={marcarAtendida} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
