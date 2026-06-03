import { useState } from 'react'
import { Plus, X } from 'lucide-react'

export default function TagInput({ label, value = [], onChange, hint }) {
  const [nombre, setNombre] = useState('')
  const [rol,    setRol]    = useState('')

  const add = () => {
    const trimmed = nombre.trim()
    if (!trimmed) return
    onChange([...value, { nombre: trimmed, rol: rol.trim() }])
    setNombre('')
    setRol('')
  }

  const remove = (i) => onChange(value.filter((_, idx) => idx !== i))

  const handleKey = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); add() }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-ink">{label}</label>
      {hint && <p className="text-xs text-inkSoft leading-snug">{hint}</p>}

      {/* Chips de personas ya añadidas */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((item, i) => (
            <span
              key={i}
              className="flex items-center gap-1.5 bg-navy/8 border border-navy/15 text-navy text-sm px-3 py-1.5 rounded-full"
            >
              <span className="font-semibold">{item.nombre}</span>
              {item.rol && <span className="text-inkSoft text-xs">· {item.rol}</span>}
              <button
                type="button"
                onClick={() => remove(i)}
                className="text-inkSoft hover:text-red-500 transition-colors ml-0.5"
                aria-label={`Eliminar a ${item.nombre}`}
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Fila de entrada */}
      <div className="flex gap-2">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Nombre"
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
        />
        <input
          value={rol}
          onChange={(e) => setRol(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Relación (ej: Tu hija)"
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
        />
        <button
          type="button"
          onClick={add}
          className="bg-navy text-white w-12 rounded-xl flex items-center justify-center shrink-0 active:opacity-75 transition"
          aria-label="Añadir persona"
        >
          <Plus size={20} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}
