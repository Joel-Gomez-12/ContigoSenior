import { useState, useEffect } from 'react'
import { Plus, Pencil } from 'lucide-react'
import { leerCirculo, leerDatosMayor, agregarPersonaCirculo } from '../../lib/supabaseClient'
import EditPersonSheet from './EditPersonSheet'

const AVATAR_COLORS = [
  'bg-teal-700', 'bg-amber-600', 'bg-rose-600',
  'bg-sky-700',  'bg-violet-700', 'bg-emerald-700',
]

const MOCK_PERSONAS = [
  { id: 'p1', nombre: 'Lucía García',  rol: 'Cuidadora principal',   es_cuidador: true,  email: 'lucia@example.com', avatar_url: null },
  { id: 'p2', nombre: 'Andrés García', rol: 'Hijo',                  es_cuidador: false, email: 'andres@example.com', avatar_url: null },
  { id: 'p3', nombre: 'Rosa Moreno',   rol: 'Amiga de toda la vida', es_cuidador: false, email: '', avatar_url: null },
]

function avatarColor(nombre) {
  let hash = 0
  for (const c of nombre) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function initials(nombre = '') {
  const parts = nombre.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return nombre.slice(0, 2).toUpperCase()
}

function esAmigo(rol = '') {
  const r = rol.toLowerCase()
  return ['amig', 'conocid', 'vecin', 'compañer', 'colega', 'amist', 'pareja'].some((k) => r.includes(k))
}

function estadoBadge(persona) {
  if (persona.es_cuidador) return { label: 'Admin',      cls: 'bg-teal-100 text-teal-700' }
  if (persona.email)       return { label: 'Completado', cls: 'bg-teal-50 text-teal-600' }
  return                          { label: 'Pendiente',  cls: 'bg-gray-100 text-gray-500' }
}

function PersonaCard({ persona, onEdit }) {
  const badge = estadoBadge(persona)
  const color = avatarColor(persona.nombre)
  const inits = initials(persona.nombre)

  return (
    <div className="bg-white rounded-2xl px-4 py-3.5 flex items-center gap-3">
      {/* Avatar: foto o iniciales */}
      <div className="w-11 h-11 rounded-full overflow-hidden shrink-0">
        {persona.avatar_url
          ? <img src={persona.avatar_url} alt={persona.nombre} className="w-full h-full object-cover" />
          : (
            <div className={`w-full h-full ${color} flex items-center justify-center`}>
              <span className="text-white text-sm font-bold">{inits}</span>
            </div>
          )
        }
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-ink text-sm leading-tight">{persona.nombre}</p>
        <p className="text-xs text-inkSoft">
          {persona.rol || '—'}{persona.es_cuidador ? ' · Tú' : ''}
        </p>
      </div>

      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${badge.cls}`}>
        {badge.label}
      </span>

      <button
        onClick={() => onEdit(persona)}
        className="p-1.5 text-inkSoft active:opacity-70 shrink-0"
        aria-label={`Editar a ${persona.nombre}`}
      >
        <Pencil size={14} />
      </button>
    </div>
  )
}

function Seccion({ titulo, personas, onEdit }) {
  if (!personas.length) return null
  return (
    <div className="mb-4">
      <p className="text-[11px] font-bold tracking-[0.18em] text-inkSoft uppercase mb-2 px-1">
        {titulo}
      </p>
      <div className="space-y-2">
        {personas.map((p) => <PersonaCard key={p.id} persona={p} onEdit={onEdit} />)}
      </div>
    </div>
  )
}

export default function TabPersonas({ mayorId, onAddPerson, newPerson }) {
  const [personas,    setPersonas]    = useState([])
  const [mayorNombre, setMayorNombre] = useState('')
  const [loading,     setLoading]     = useState(true)
  const [editPersona, setEditPersona] = useState(null)

  useEffect(() => {
    async function load() {
      if (!mayorId) {
        setPersonas(MOCK_PERSONAS)
        setLoading(false)
        return
      }
      try {
        const [circulo, datos] = await Promise.all([
          leerCirculo(mayorId),
          leerDatosMayor(mayorId),
        ])
        setPersonas(circulo)
        setMayorNombre(datos?.nombre ?? '')
      } catch {
        setPersonas(MOCK_PERSONAS)
      }
      setLoading(false)
    }
    load()
  }, [mayorId])

  // Nueva persona añadida desde AddPersonSheet
  useEffect(() => {
    if (!newPerson || !mayorId) return
    agregarPersonaCirculo(mayorId, newPerson)
      .then((guardada) => {
        setPersonas((prev) => {
          if (prev.some((p) => p.id === guardada.id)) return prev
          return [...prev, guardada]
        })
      })
      .catch(() => {})
  }, [newPerson, mayorId])

  const familia = personas.filter((p) => !esAmigo(p.rol))
  const amigos  = personas.filter((p) =>  esAmigo(p.rol))

  return (
    <div className="relative flex flex-col min-h-full">
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0 relative">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-1">
          Red de apoyo
        </p>
        <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">Personas</h1>
        <p className="text-sm text-cream/60 mt-0.5">
          {mayorNombre ? `Familia y amigos de ${mayorNombre}` : 'Familia y amigos del mayor'}
        </p>
        <button
          onClick={onAddPerson}
          className="absolute top-10 right-5 w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center active:opacity-70 transition"
          aria-label="Añadir persona"
        >
          <Plus size={20} strokeWidth={2} className="text-white" />
        </button>
      </header>

      <div className="flex-1 bg-cream px-4 py-5 pb-6 overflow-y-auto">
        {loading && (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-gray-200 rounded-2xl" />)}
          </div>
        )}

        {!loading && personas.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="text-5xl mb-4">👥</div>
            <p className="font-serif text-xl text-navy font-semibold mb-2">Sin personas aún</p>
            <p className="text-sm text-inkSoft leading-snug">
              Pulsa + para añadir a las personas más cercanas al mayor.
            </p>
          </div>
        )}

        {!loading && personas.length > 0 && (
          <>
            <Seccion titulo="Familia" personas={familia} onEdit={setEditPersona} />
            <Seccion titulo="Amigos"  personas={amigos}  onEdit={setEditPersona} />

            <button
              onClick={onAddPerson}
              className="w-full mt-2 py-3.5 rounded-2xl border-2 border-navyDark/20 text-navyDark text-sm font-semibold active:opacity-70 transition"
            >
              + Invitar a alguien
            </button>
          </>
        )}
      </div>

      {/* Sheet de edición */}
      <EditPersonSheet
        persona={editPersona}
        mayorId={mayorId}
        onClose={() => setEditPersona(null)}
        onSave={(updated) => {
          setPersonas((prev) => prev.map((p) => p.id === updated.id ? updated : p))
          setEditPersona(null)
        }}
        onDelete={(id) => {
          setPersonas((prev) => prev.filter((p) => p.id !== id))
          setEditPersona(null)
        }}
      />
    </div>
  )
}
