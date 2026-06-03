import { useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import StepLayout    from '../components/forms/StepLayout'
import InputField    from '../components/forms/InputField'
import TextAreaField from '../components/forms/TextAreaField'
import { guardarRecuerdos } from '../lib/supabaseClient'

const STEPS = [
  {
    id:          'presentacion',
    titulo:      'Preséntate',
    descripcion: 'María querrá saber quién eres para mencionarte con cariño.',
  },
  {
    id:          'anecdotas',
    titulo:      'Un recuerdo para compartir',
    descripcion: '¿Hay algo especial que María pueda mencionar cuando hablen?',
  },
]

const TOTAL = STEPS.length

const INITIAL = {
  nombre:   '',
  relacion: '',
  anecdota: '',
}

function PantallaExito({ nombre }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-navyDark px-8 text-center">
      <div className="text-6xl mb-6">🌟</div>
      <h2 className="font-serif text-[2rem] text-cream font-bold leading-tight mb-3">
        ¡Gracias, {nombre || 'amigo/a'}!
      </h2>
      <p className="text-cream/70 text-base leading-relaxed mb-10 max-w-xs">
        Tu recuerdo ya está con María. Lo usará para que las conversaciones
        sean más cálidas y especiales.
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

export default function PortalAmigos() {
  const [searchParams] = useSearchParams()
  const refMayorId     = searchParams.get('ref')

  const [data,      setData]      = useState(INITIAL)
  const [step,      setStep]      = useState(0)
  const [dir,       setDir]       = useState('forward')
  const [warnings,  setWarnings]  = useState({})
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [saved,     setSaved]     = useState(false)
  const animKey = useRef(0)

  if (saved) return <PantallaExito nombre={data.nombre} />

  const current = STEPS[step]

  const update = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }))
    if (warnings[field]) setWarnings((prev) => ({ ...prev, [field]: null }))
  }

  const validate = () => {
    if (step === 0 && !data.nombre.trim()) {
      setWarnings({ nombre: 'Tu nombre ayuda a María a presentarte con cariño.' })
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

    // Prioridad: ?ref del enlace > localStorage
    const mayorId = refMayorId ?? localStorage.getItem('mayor_id') ?? crypto.randomUUID()
    if (!refMayorId) localStorage.setItem('mayor_id', mayorId)

    const recuerdos = [
      {
        categoria: 'amigo',
        contenido: [
          `Amigo/a: ${data.nombre}${data.relacion ? ` (${data.relacion})` : ''}`,
          data.anecdota.trim() ? `Recuerdo: ${data.anecdota}` : '',
        ].filter(Boolean).join('\n'),
      },
    ]

    try {
      await guardarRecuerdos(mayorId, recuerdos)
      setSaved(true)
    } catch (err) {
      setSaveError(err.message || 'No se pudo guardar. Por favor, inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const isLastStep = step === TOTAL - 1
  const animClass  = dir === 'forward' ? 'step-enter-forward' : 'step-enter-back'

  return (
    <StepLayout
      etiqueta="Para los amigos"
      titulo={current.titulo}
      descripcion={current.descripcion}
      stepIndex={step}
      totalSteps={TOTAL}
      onBack={goBack}
      onNext={isLastStep ? handleSave : goNext}
      nextLabel={isLastStep ? 'Guardar recuerdo' : 'Siguiente'}
      isLoading={saving}
      error={saveError}
    >
      <div key={animKey.current} className={animClass}>
        {/* ── Paso 0: Presentación ── */}
        {step === 0 && (
          <div className="space-y-5">
            <InputField
              label="¿Cómo te llamas?"
              name="nombre"
              value={data.nombre}
              onChange={update}
              placeholder="Tu nombre"
              required
              warning={warnings.nombre}
            />
            <InputField
              label="¿Cuál es tu relación con ella o él?"
              name="relacion"
              value={data.relacion}
              onChange={update}
              placeholder="Por ejemplo: amiga del barrio, vecino de toda la vida, compañero del coro…"
              hint="Así María sabrá cómo presentarte cuando lo mencione."
            />
          </div>
        )}

        {/* ── Paso 1: Anécdota ── */}
        {step === 1 && (
          <div className="space-y-5">
            <TextAreaField
              label="¿Hay algún recuerdo o historia que quieras compartir con María?"
              name="anecdota"
              value={data.anecdota}
              onChange={update}
              placeholder="Por ejemplo: Carmen y yo íbamos juntas al mercado todos los martes. Una vez nos perdimos en el mercado de las flores y nos reímos muchísimo."
              rows={6}
              hint="María podrá mencionarlo en la conversación para alegrarle el día."
            />
          </div>
        )}
      </div>
    </StepLayout>
  )
}
