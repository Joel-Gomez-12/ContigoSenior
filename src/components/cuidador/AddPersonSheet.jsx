import { useState, useEffect } from 'react'
import { X } from 'lucide-react'

const EMPTY = { nombre: '', rol: '', email: '', es_cuidador: false }

export default function AddPersonSheet({ isOpen, onClose, onSave }) {
  const [form, setForm]     = useState(EMPTY)
  const [warning, setWarning] = useState('')
  const [saving, setSaving]  = useState(false)

  // Resetea el formulario cada vez que se abre
  useEffect(() => {
    if (isOpen) { setForm(EMPTY); setWarning('') }
  }, [isOpen])

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const handleSave = async () => {
    if (!form.nombre.trim()) {
      setWarning('El nombre es necesario.')
      return
    }
    setSaving(true)
    await onSave({ ...form, nombre: form.nombre.trim(), id: crypto.randomUUID() })
    setSaving(false)
    onClose()
  }

  return (
    <>
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-black/50 z-30 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-creamCard rounded-t-[2rem] z-40 transition-transform duration-300 ease-out ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        <div className="px-6 pt-4 pb-8">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-serif text-xl text-navy font-semibold">Añadir al círculo</h3>
            <button onClick={onClose} className="text-inkSoft active:opacity-70">
              <X size={22} />
            </button>
          </div>

          <div className="space-y-4">
            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">
                Nombre <span className="text-gold">*</span>
              </label>
              <input
                value={form.nombre}
                onChange={(e) => { update('nombre', e.target.value); setWarning('') }}
                placeholder="Por ejemplo: Lucía"
                className={`w-full rounded-xl border bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition ${
                  warning ? 'border-amber-400' : 'border-gray-200'
                }`}
              />
              {warning && <p className="text-xs text-amber-600">{warning}</p>}
            </div>

            {/* Rol */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Relación con el mayor</label>
              <input
                value={form.rol}
                onChange={(e) => update('rol', e.target.value)}
                placeholder="Por ejemplo: Tu hija, Tu vecino…"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
              />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Email (opcional)</label>
              <p className="text-xs text-inkSoft">Para recibir notificaciones y resúmenes</p>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
              />
            </div>

            {/* Es cuidador */}
            <label className="flex items-center gap-3 bg-white rounded-xl px-4 py-4 border border-gray-200 cursor-pointer">
              <div
                onClick={() => update('es_cuidador', !form.es_cuidador)}
                className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${
                  form.es_cuidador ? 'bg-navy' : 'bg-gray-200'
                }`}
              >
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  form.es_cuidador ? 'translate-x-4' : 'translate-x-0'
                }`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Cuidador principal</p>
                <p className="text-xs text-inkSoft">Recibe el resumen diario por email</p>
              </div>
            </label>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full mt-6 bg-gold text-navy font-bold text-lg py-4 rounded-2xl active:opacity-75 disabled:opacity-40 transition"
          >
            {saving ? 'Guardando…' : 'Añadir persona'}
          </button>
        </div>
      </div>
    </>
  )
}
