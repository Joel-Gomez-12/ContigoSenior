import { useState, useEffect, useCallback } from 'react'
import { Trash2, Crown } from 'lucide-react'
import { leerCirculo, agregarPersonaCirculo, eliminarPersonaCirculo } from '../../lib/supabaseClient'

const AVATAR_COLORS = [
  'bg-teal-700', 'bg-amber-600', 'bg-rose-600',
  'bg-sky-700',  'bg-violet-700', 'bg-emerald-700',
]

const MOCK_PERSONAS = [
  { id: 'p1', nombre: 'Lucía',   rol: 'Tu hija',    es_cuidador: true,  email: 'lucia@example.com' },
  { id: 'p2', nombre: 'Andrés',  rol: 'Tu hijo',    es_cuidador: false, email: '' },
  { id: 'p3', nombre: 'Martina', rol: 'Tu nieta',   es_cuidador: false, email: '' },
]

function avatarColor(nombre) {
  let hash = 0
  for (const c of nombre) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function PersonaCard({ persona, onDelete }) {
  return (
    <div className="bg-white rounded-2xl px-4 py-4 flex items-center gap-3">
      <div className={`w-12 h-12 rounded-full ${avatarColor(persona.nombre)} flex items-center justify-center shrink-0 shadow-sm`}>
        <span className="text-white text-lg font-bold">
          {persona.nombre.charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-ink">{persona.nombre}</p>
          {persona.es_cuidador && (
            <Crown size={13} className="text-gold shrink-0" />
          )}
        </div>
        <p className="text-xs text-inkSoft">{persona.rol || '—'}</p>
        {persona.email && (
          <p className="text-xs text-inkSoft/70 truncate">{persona.email}</p>
        )}
      </div>
      <button
        onClick={() => onDelete(persona)}
        className="p-2 text-inkSoft hover:text-red-500 transition-colors active:opacity-70"
        aria-label={`Eliminar a ${persona.nombre}`}
      >
        <Trash2 size={18} />
      </button>
    </div>
  )
}

function ConfirmModal({ persona, onConfirm, onCancel }) {
  if (!persona) return null
  return (
    <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50 px-6">
      <div className="bg-white rounded-2xl p-6 w-full">
        <h3 className="font-serif text-xl text-navy font-semibold mb-1">
          ¿Eliminar a {persona.nombre}?
        </h3>
        <p className="text-sm text-inkSoft mb-6 leading-snug">
          Se eliminará del círculo. Puedes volver a añadirle cuando quieras.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-ink text-sm font-medium active:opacity-75"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-bold active:opacity-75"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TabCirculo({ mayorId, onAddPerson, newPerson }) {
  const [personas,       setPersonas]       = useState([])
  const [loading,        setLoading]        = useState(true)
  const [confirmDelete,  setConfirmDelete]  = useState(null)

  useEffect(() => {
    async function load() {
      if (!mayorId) {
        await new Promise((r) => setTimeout(r, 400))
        setPersonas(MOCK_PERSONAS)
        setLoading(false)
        return
      }
      try {
        const data = await leerCirculo(mayorId)
        setPersonas(data)
      } catch {
        setPersonas(MOCK_PERSONAS)
      }
      setLoading(false)
    }
    load()
  }, [mayorId])

  // Recibe nueva persona cuando el padre cierra el sheet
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

  const handleDeleteConfirm = useCallback(async () => {
    const id = confirmDelete.id
    setPersonas((prev) => prev.filter((p) => p.id !== id))
    setConfirmDelete(null)
    await eliminarPersonaCirculo(id).catch(() => {})
  }, [confirmDelete])

  return (
    <div className="relative flex flex-col min-h-full">
      <header className="bg-navyDark px-6 pt-10 pb-6 text-white shrink-0">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-1">
          Panel Cuidador
        </p>
        <h1 className="font-serif text-[2rem] font-bold text-cream leading-tight">Círculo</h1>
        <p className="text-sm text-cream/60 mt-0.5">
          Las personas más cercanas al mayor
        </p>
      </header>

      <div className="flex-1 bg-cream px-4 py-5 pb-24 overflow-y-auto">
        {loading && (
          <div className="space-y-3 animate-pulse">
            {[1,2,3].map((i) => <div key={i} className="h-16 bg-gray-200 rounded-2xl" />)}
          </div>
        )}

        {!loading && personas.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="text-5xl mb-4">👥</div>
            <p className="font-serif text-xl text-navy font-semibold mb-2">
              El círculo está vacío
            </p>
            <p className="text-sm text-inkSoft leading-snug">
              Añade a las personas más importantes para el mayor pulsando el botón dorado.
            </p>
          </div>
        )}

        {!loading && personas.length > 0 && (
          <div className="space-y-2">
            {personas.map((p) => (
              <PersonaCard key={p.id} persona={p} onDelete={setConfirmDelete} />
            ))}
            <p className="text-xs text-inkSoft text-center pt-3">
              <Crown size={11} className="inline text-gold mr-1" />
              La corona indica cuidador principal (recibe resúmenes)
            </p>
          </div>
        )}
      </div>

      {/* Botón flotante "+" */}
      <button
        onClick={onAddPerson}
        className="absolute bottom-5 right-5 w-14 h-14 bg-gold rounded-full flex items-center justify-center shadow-lg text-navy text-3xl font-light active:opacity-75 transition z-10"
        aria-label="Añadir persona al círculo"
      >
        +
      </button>

      {/* Modal de confirmación */}
      <ConfirmModal
        persona={confirmDelete}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
