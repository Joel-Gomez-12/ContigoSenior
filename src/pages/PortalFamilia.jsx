import { useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import StepLayout    from '../components/forms/StepLayout'
import InputField    from '../components/forms/InputField'
import TextAreaField from '../components/forms/TextAreaField'
import TagInput      from '../components/forms/TagInput'
import { guardarRecuerdos, crearMayor } from '../lib/supabaseClient'
import { useAuth } from '../hooks/useAuth'

// ─── Configuración de pasos ──────────────────────────────────────────────────

const STEPS = [
  {
    id: 'biografia',
    categoria: 'biografia',
    titulo: 'Tu ser querido',
    descripcion: 'Cuéntanos quién es la persona que va a hablar con María.',
  },
  {
    id: 'familia',
    categoria: 'familia',
    titulo: 'Su familia cercana',
    descripcion: '¿Quiénes son las personas más importantes en su vida?',
  },
  {
    id: 'aficiones',
    categoria: 'aficiones',
    titulo: 'Sus aficiones y gustos',
    descripcion: '¿Qué le gusta hacer? ¿De qué temas disfruta hablar?',
  },
  {
    id: 'salud',
    categoria: 'salud',
    titulo: 'Salud y bienestar',
    descripcion: 'María lo tendrá en cuenta. Es información confidencial.',
  },
  {
    id: 'temas_evitar',
    categoria: 'temas_evitar',
    titulo: 'Temas a evitar',
    descripcion: '¿Hay algo de lo que prefiera no hablar?',
  },
  {
    id: 'anecdotas',
    categoria: 'anecdota',
    titulo: 'Recuerdos bonitos',
    descripcion: 'Anécdotas o momentos especiales que María puede mencionar.',
  },
  {
    id: 'confirmacion',
    categoria: null,
    titulo: '¿Todo está bien?',
    descripcion: 'Revisa la información antes de guardar. Siempre podrás editarla más tarde.',
  },
]

const TOTAL = STEPS.length

// ─── Estado inicial del formulario ──────────────────────────────────────────

const INITIAL = {
  nombre:       '',
  edad:         '',
  voz:          'default',
  personas:     [],
  sobreFamilia: '',
  aficiones:    '',
  salud:        '',
  temasEvitar:  '',
  anecdotas:    '',
}

// ─── Pantalla de éxito ───────────────────────────────────────────────────────

function PantallaExito({ nombre }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-navyDark px-8 text-center">
      <div className="text-6xl mb-6">💜</div>
      <h2 className="font-serif text-[2rem] text-cream font-bold leading-tight mb-3">
        ¡Muchas gracias!
      </h2>
      <p className="text-cream/70 text-base leading-relaxed mb-10 max-w-xs">
        María ya conoce a {nombre || 'tu ser querido'}. Las próximas
        conversaciones serán mucho más cercanas y especiales.
      </p>
      <button
        onClick={() => navigate('/')}
        className="bg-gold text-navy font-bold px-10 py-4 rounded-2xl text-lg active:opacity-75"
      >
        Ir a la app
      </button>
    </div>
  )
}

// ─── Resumen de confirmación (paso 7) ────────────────────────────────────────

function ResumenConfirmacion({ data }) {
  const filas = [
    { label: 'Nombre',           value: [data.nombre, data.edad ? `${data.edad} años` : ''].filter(Boolean).join(', ') },
    { label: 'Familia cercana',  value: data.personas.map((p) => `${p.nombre}${p.rol ? ` · ${p.rol}` : ''}`).join('\n') },
    { label: 'Aficiones',        value: data.aficiones },
    { label: 'Recuerdos',        value: data.anecdotas },
    { label: 'Temas a evitar',   value: data.temasEvitar },
  ].filter((f) => f.value.trim())

  return (
    <div className="space-y-3">
      <p className="text-sm text-inkSoft leading-snug mb-4">
        La información de salud es confidencial y nunca aparece en resúmenes.
      </p>
      {filas.map((f) => (
        <div key={f.label} className="bg-white rounded-2xl p-4">
          <p className="text-[11px] font-bold text-inkSoft uppercase tracking-wider mb-1">
            {f.label}
          </p>
          <p className="text-sm text-ink whitespace-pre-line leading-snug">{f.value}</p>
        </div>
      ))}
      {filas.length === 0 && (
        <p className="text-sm text-inkSoft text-center py-6">
          No has introducido información todavía. Puedes volver atrás para añadir.
        </p>
      )}
    </div>
  )
}

// ─── Componente principal ────────────────────────────────────────────────────

export default function PortalFamilia() {
  const navigate         = useNavigate()
  const { user }         = useAuth()
  const [searchParams]   = useSearchParams()
  const refMayorId       = searchParams.get('ref')  // ?ref=UUID cuando se comparte el enlace

  const [data,      setData]     = useState(INITIAL)
  const [step,      setStep]     = useState(0)
  const [dir,       setDir]      = useState('forward')
  const [warnings,  setWarnings] = useState({})
  const [saving,    setSaving]   = useState(false)
  const [saveError, setSaveError]= useState(null)
  const [saved,     setSaved]    = useState(false)
  const animKey = useRef(0)

  if (saved) return <PantallaExito nombre={data.nombre} />

  const current = STEPS[step]

  const update = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }))
    if (warnings[field]) setWarnings((prev) => ({ ...prev, [field]: null }))
  }

  // Validación: solo nombre es obligatorio (paso 0)
  const validate = () => {
    if (step === 0 && !data.nombre.trim()) {
      setWarnings({ nombre: 'El nombre es necesario para que María sepa cómo llamarle.' })
      return false
    }
    return true
  }

  const goNext = () => {
    if (!validate()) return
    setDir('forward')
    animKey.current += 1
    setSaveError(null)
    setWarnings({})
    setStep((s) => s + 1)
  }

  const goBack = () => {
    setDir('back')
    animKey.current += 1
    setSaveError(null)
    setWarnings({})
    setStep((s) => Math.max(0, s - 1))
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveError(null)

    try {
      let mayorId = refMayorId  // Si es enlace compartido, usamos ese mayor

      if (!mayorId) {
        if (user) {
          // Cuidador autenticado: crear el mayor en la BD y vincularlo
          mayorId = await crearMayor(data.nombre, data.edad, data.voz, user.id)
        } else {
          // Modo dev / sin auth: UUID local
          mayorId = localStorage.getItem('mayor_id') ?? crypto.randomUUID()
        }
      }

      localStorage.setItem('mayor_id',     mayorId)
      if (data.nombre) localStorage.setItem('mayor_nombre', data.nombre)

      const recuerdos = [
        data.nombre && {
          categoria: 'biografia',
          contenido: `Nombre: ${data.nombre}${data.edad ? `, ${data.edad} años` : ''}. Voz preferida: ${data.voz}.`,
        },
        (data.personas.length > 0 || data.sobreFamilia.trim()) && {
          categoria: 'familia',
          contenido: [
            data.personas.length > 0
              ? data.personas.map((p) => `${p.nombre}${p.rol ? ` (${p.rol})` : ''}`).join(', ')
              : '',
            data.sobreFamilia,
          ].filter(Boolean).join('\n'),
        },
        data.aficiones.trim()   && { categoria: 'aficiones',    contenido: data.aficiones },
        data.salud.trim()       && { categoria: 'salud',        contenido: data.salud },
        data.temasEvitar.trim() && { categoria: 'temas_evitar', contenido: data.temasEvitar },
        data.anecdotas.trim()   && { categoria: 'anecdota',     contenido: data.anecdotas },
      ].filter(Boolean)

      await guardarRecuerdos(mayorId, recuerdos)

      // Cuidador que acaba de crear su mayor → ir al panel
      if (user && !refMayorId) {
        navigate('/cuidador')
      } else {
        setSaved(true)
      }
    } catch (err) {
      setSaveError(err.message || 'No se pudo guardar. Por favor, inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const isLastStep   = step === TOTAL - 1
  const animClass    = dir === 'forward' ? 'step-enter-forward' : 'step-enter-back'

  return (
    <StepLayout
      etiqueta="Para la familia"
      titulo={current.titulo}
      descripcion={current.descripcion}
      stepIndex={step}
      totalSteps={TOTAL}
      onBack={goBack}
      onNext={isLastStep ? handleSave : goNext}
      nextLabel={isLastStep ? 'Guardar' : 'Siguiente'}
      isLoading={saving}
      error={saveError}
    >
      <div key={animKey.current} className={animClass}>
        {/* ── Paso 0: Información básica ── */}
        {step === 0 && (
          <div className="space-y-5">
            <InputField
              label="¿Cómo se llama tu ser querido?"
              name="nombre"
              value={data.nombre}
              onChange={update}
              placeholder="Por ejemplo: Carmen"
              required
              warning={warnings.nombre}
            />
            <InputField
              label="¿Cuántos años tiene?"
              name="edad"
              value={data.edad}
              onChange={update}
              placeholder="Por ejemplo: 78"
              type="number"
              inputMode="numeric"
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink" htmlFor="voz">
                Voz preferida de María
              </label>
              <p className="text-xs text-inkSoft">
                La voz con la que María hablará con ella o él
              </p>
              <select
                id="voz"
                value={data.voz}
                onChange={(e) => update('voz', e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition appearance-none"
              >
                <option value="default">Voz por defecto</option>
                <option value="calm">Voz calmada</option>
                <option value="warm">Voz cálida</option>
              </select>
            </div>
          </div>
        )}

        {/* ── Paso 1: Familia cercana ── */}
        {step === 1 && (
          <div className="space-y-5">
            <TagInput
              label="Personas de su familia"
              value={data.personas}
              onChange={(v) => update('personas', v)}
              hint="Añade a cada familiar con su nombre y relación. Pulsa Intro o el botón + para añadir."
            />
            <TextAreaField
              label="¿Algo más que María deba saber sobre la familia?"
              name="sobreFamilia"
              value={data.sobreFamilia}
              onChange={update}
              placeholder="Por ejemplo: tiene una relación muy especial con su nieta Martina, que vive en Barcelona…"
              rows={4}
            />
          </div>
        )}

        {/* ── Paso 2: Aficiones ── */}
        {step === 2 && (
          <div className="space-y-5">
            <TextAreaField
              label="¿Qué le gusta hacer o de qué disfruta hablar?"
              name="aficiones"
              value={data.aficiones}
              onChange={update}
              placeholder="Por ejemplo: le encanta la jardinería, el fútbol, cocinar recetas antiguas, ver series de tarde… Le gusta hablar del pueblo donde creció."
              rows={5}
              hint="Cuanto más detallado, mejor podrá conversar María sobre sus temas favoritos."
            />
          </div>
        )}

        {/* ── Paso 3: Salud ── */}
        {step === 3 && (
          <div className="space-y-5">
            <TextAreaField
              label="Medicamentos o limitaciones que María debe conocer"
              name="salud"
              value={data.salud}
              onChange={update}
              placeholder="Por ejemplo: toma pastilla para la tensión a las 10h, tiene problemas de movilidad en la rodilla derecha, no puede estar mucho tiempo de pie…"
              rows={5}
              sensitive
            />
          </div>
        )}

        {/* ── Paso 4: Temas a evitar ── */}
        {step === 4 && (
          <div className="space-y-5">
            <TextAreaField
              label="¿Hay temas que sea mejor no mencionar?"
              name="temasEvitar"
              value={data.temasEvitar}
              onChange={update}
              placeholder="Por ejemplo: el fallecimiento de su marido aún le duele mucho. Prefiere no hablar del conflicto con su hermano Juan."
              rows={5}
              hint="María evitará estos temas para que la conversación sea siempre agradable."
            />
          </div>
        )}

        {/* ── Paso 5: Anécdotas ── */}
        {step === 5 && (
          <div className="space-y-5">
            <TextAreaField
              label="Comparte algún recuerdo bonito o anécdota especial"
              name="anecdotas"
              value={data.anecdotas}
              onChange={update}
              placeholder="Por ejemplo: de joven fue a un viaje a París con su marido que recuerda con mucho cariño. Ganó un concurso de bordado en el pueblo cuando tenía 30 años."
              rows={6}
              hint="María podrá preguntarle por estos momentos y hacer la conversación muy especial."
            />
          </div>
        )}

        {/* ── Paso 6: Confirmación ── */}
        {step === 6 && <ResumenConfirmacion data={data} />}
      </div>
    </StepLayout>
  )
}
