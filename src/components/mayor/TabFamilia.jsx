import { useState, useEffect } from 'react'
import { leerCirculo } from '../../lib/supabaseClient'

const AVATAR_COLORS = [
  'bg-teal-700', 'bg-amber-600', 'bg-rose-600',
  'bg-sky-700',  'bg-violet-700', 'bg-emerald-700',
]

const MOCK_FAMILY = [
  { id: 1, nombre: 'Lucía',   rol: 'Tu hija' },
  { id: 2, nombre: 'Andrés',  rol: 'Tu hijo' },
  { id: 3, nombre: 'Martina', rol: 'Tu nieta' },
]

function avatarColor(nombre) {
  let hash = 0
  for (const c of nombre) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function PersonCard({ person, onTap }) {
  const color = avatarColor(person.nombre)
  return (
    <button
      onClick={() => onTap(person)}
      className="bg-creamCard rounded-2xl py-6 flex flex-col items-center gap-2 active:scale-95 transition-transform"
    >
      <div className={`w-[68px] h-[68px] rounded-full overflow-hidden shadow-md ${person.avatar_url ? '' : color} flex items-center justify-center`}>
        {person.avatar_url
          ? <img src={person.avatar_url} alt={person.nombre} className="w-full h-full object-cover" />
          : <span className="text-white text-2xl font-bold">{person.nombre.charAt(0).toUpperCase()}</span>
        }
      </div>
      <p className="font-semibold text-ink text-base">{person.nombre}</p>
      <p className="text-xs text-inkSoft">{person.rol || '—'}</p>
    </button>
  )
}

export default function TabFamilia({ mayorId }) {
  const [personas, setPersonas] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    async function load() {
      if (!mayorId) {
        await new Promise((r) => setTimeout(r, 400))
        setPersonas(MOCK_FAMILY)
        setLoading(false)
        return
      }
      try {
        const data = await leerCirculo(mayorId)
        setPersonas(data.length > 0 ? data : MOCK_FAMILY)
      } catch {
        setPersonas(MOCK_FAMILY)
      }
      setLoading(false)
    }
    load()
  }, [mayorId])

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-[#456b90] px-6 pt-10 pb-7 text-white">
        <p className="text-[11px] font-semibold tracking-[0.18em] opacity-70 uppercase">Tu familia</p>
        <h1 className="font-serif text-[2rem] font-bold mt-1 leading-tight">Personas que te aman</h1>
        <p className="text-sm opacity-80 mt-1">Toca para hablar con ellos.</p>
      </header>

      <div className="flex-1 bg-cream px-4 py-4 overflow-y-auto">
        {loading && (
          <div className="grid grid-cols-2 gap-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 bg-gray-200 rounded-2xl" />
            ))}
          </div>
        )}

        {!loading && personas.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="text-5xl mb-4">👨‍👩‍👧</div>
            <p className="font-serif text-xl text-navy font-semibold mb-2">
              El círculo está vacío
            </p>
            <p className="text-sm text-inkSoft leading-snug">
              Tu cuidador puede añadir personas desde su panel.
            </p>
          </div>
        )}

        {!loading && personas.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {personas.map((person) => (
              <PersonCard key={person.id} person={person} onTap={setSelected} />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="absolute inset-0 bg-black/50 flex items-end justify-center z-20"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-creamCard w-full rounded-t-3xl p-8 flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`w-20 h-20 rounded-full overflow-hidden ${selected.avatar_url ? '' : avatarColor(selected.nombre)} flex items-center justify-center`}>
              {selected.avatar_url
                ? <img src={selected.avatar_url} alt={selected.nombre} className="w-full h-full object-cover" />
                : <span className="text-white text-3xl font-bold">{selected.nombre.charAt(0).toUpperCase()}</span>
              }
            </div>
            <div className="text-center">
              <p className="font-serif text-2xl text-navy">{selected.nombre}</p>
              <p className="text-sm text-inkSoft">{selected.rol || '—'}</p>
            </div>
            {selected.telefono ? (
              <a
                href={`tel:${selected.telefono}`}
                className="w-full bg-navy text-white py-4 rounded-2xl font-semibold text-lg text-center block active:opacity-75 transition"
              >
                📞 Llamar a {selected.nombre}
              </a>
            ) : (
              <div className="w-full bg-gray-100 text-inkSoft py-4 rounded-2xl font-semibold text-lg text-center">
                Sin número de teléfono
              </div>
            )}
            <button className="text-sm text-inkSoft" onClick={() => setSelected(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
