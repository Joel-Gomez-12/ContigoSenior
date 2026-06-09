import { useState, useEffect, useRef } from 'react'
import { X, Camera } from 'lucide-react'
import { subirFotoPersona, actualizarPersonaCirculo, eliminarPersonaCirculo } from '../../lib/supabaseClient'

const AVATAR_COLORS = [
  'bg-teal-700', 'bg-amber-600', 'bg-rose-600',
  'bg-sky-700',  'bg-violet-700', 'bg-emerald-700',
]

function avatarColor(nombre = '') {
  let hash = 0
  for (const c of nombre) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function initials(nombre = '') {
  const parts = nombre.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return nombre.slice(0, 2).toUpperCase()
}

export default function EditPersonSheet({ persona, mayorId, onClose, onSave, onDelete }) {
  const isOpen = Boolean(persona)

  const [form,       setForm]       = useState({ nombre: '', rol: '', email: '', telefono: '' })
  const [preview,    setPreview]    = useState(null)
  const [newFile,    setNewFile]    = useState(null)
  const [uploading,  setUploading]  = useState(false)
  const [saving,     setSaving]     = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [warning,    setWarning]    = useState('')
  const fileRef = useRef()

  useEffect(() => {
    if (persona) {
      setForm({ nombre: persona.nombre || '', rol: persona.rol || '', email: persona.email || '', telefono: persona.telefono || '' })
      setPreview(persona.avatar_url || null)
      setNewFile(null)
      setConfirmDel(false)
      setWarning('')
    }
  }, [persona])

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setNewFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    if (!form.nombre.trim()) { setWarning('El nombre es obligatorio.'); return }
    if (!persona) return
    setSaving(true)
    try {
      let avatar_url = persona.avatar_url || null
      if (newFile && mayorId) {
        setUploading(true)
        avatar_url = await subirFotoPersona(mayorId, persona.id, newFile)
        setUploading(false)
      }
      await actualizarPersonaCirculo(persona.id, {
        nombre:   form.nombre.trim(),
        rol:      form.rol.trim(),
        email:    form.email.trim(),
        telefono: form.telefono.trim(),
        avatar_url,
      })
      onSave({ ...persona, ...form, nombre: form.nombre.trim(), telefono: form.telefono.trim(), avatar_url })
    } catch (err) {
      setWarning('Error al guardar. Inténtalo de nuevo.')
      setUploading(false)
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!persona) return
    await eliminarPersonaCirculo(persona.id).catch(() => {})
    onDelete(persona.id)
  }

  const color = avatarColor(form.nombre || persona?.nombre || '')
  const inits = initials(form.nombre || persona?.nombre || '')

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
        className={`absolute bottom-0 left-0 right-0 bg-creamCard rounded-t-[2rem] z-40 transition-transform duration-300 ease-out overflow-y-auto max-h-[92vh] ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        <div className="px-6 pt-2 pb-12">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif text-xl text-navy font-semibold">Editar persona</h3>
            <button onClick={onClose} className="text-inkSoft active:opacity-70">
              <X size={22} />
            </button>
          </div>

          {/* Avatar con botón de foto */}
          <div className="flex justify-center mb-6">
            <button
              onClick={() => fileRef.current?.click()}
              className="relative"
              aria-label="Cambiar foto"
            >
              <div className={`w-24 h-24 rounded-full overflow-hidden ${!preview ? color : ''} flex items-center justify-center shadow`}>
                {preview
                  ? <img src={preview} alt={form.nombre} className="w-full h-full object-cover" />
                  : <span className="text-white text-2xl font-bold">{inits}</span>
                }
              </div>
              {/* Badge cámara */}
              <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-gold rounded-full flex items-center justify-center shadow-md">
                <Camera size={15} className="text-navy" />
              </div>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
          <p className="text-center text-xs text-inkSoft mb-5">
            Toca el avatar para añadir o cambiar la foto
          </p>

          {/* Campos */}
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">
                Nombre <span className="text-gold">*</span>
              </label>
              <input
                value={form.nombre}
                onChange={(e) => { update('nombre', e.target.value); setWarning('') }}
                className={`w-full rounded-xl border bg-white px-4 py-3.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition ${
                  warning ? 'border-amber-400' : 'border-gray-200'
                }`}
              />
              {warning && <p className="text-xs text-red-500">{warning}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Relación con el mayor</label>
              <input
                value={form.rol}
                onChange={(e) => update('rol', e.target.value)}
                placeholder="Tu hija, Tu vecino…"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Teléfono</label>
              <input
                type="tel"
                value={form.telefono}
                onChange={(e) => update('telefono', e.target.value)}
                placeholder="+34 600 000 000"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
              />
            </div>
          </div>

          {/* Guardar */}
          <button
            onClick={handleSave}
            disabled={saving || uploading}
            className="w-full mt-6 bg-navy text-cream font-bold text-base py-4 rounded-2xl active:opacity-75 disabled:opacity-40 transition"
          >
            {uploading ? 'Subiendo foto…' : saving ? 'Guardando…' : 'Guardar cambios'}
          </button>

          {/* Eliminar */}
          {!confirmDel ? (
            <button
              onClick={() => setConfirmDel(true)}
              className="w-full mt-3 py-3.5 rounded-2xl border border-red-200 text-red-500 text-sm font-semibold active:opacity-70 transition"
            >
              Eliminar del círculo
            </button>
          ) : (
            <div className="mt-3 flex gap-3">
              <button
                onClick={() => setConfirmDel(false)}
                className="flex-1 py-3.5 rounded-2xl border border-gray-200 text-inkSoft text-sm font-semibold active:opacity-70"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white text-sm font-bold active:opacity-75"
              >
                Sí, eliminar
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
