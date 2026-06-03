import { useState, useEffect } from 'react'
import { supabase, leerResumenDiario } from '../lib/supabaseClient'

const MOCK_RESUMEN = {
  id:           'mock-1',
  fecha:        new Date().toISOString(),
  estado_animo: 'animada',
  resumen:
    'Carmen estuvo muy activa y animada durante la conversación de hoy. ' +
    'Habló con mucho cariño de su nieta Martina y recordó con alegría el ' +
    'viaje a París de su luna de miel. Preguntó varias veces cuándo vendría ' +
    'Lucía a visitarla y mencionó que el flan que le trajo la semana pasada ' +
    'estaba delicioso. En general, la conversación transcurrió en un tono ' +
    'muy positivo y se la notó con ganas de hablar.',
  destacados: [
    'Mencionó el viaje a París con mucho cariño',
    'Preguntó varias veces por la visita de Lucía',
    'Expresó que se siente acompañada y contenta',
  ],
}

export function useResumenDiario(mayorId) {
  const [resumen, setResumen] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    if (!mayorId) { setLoading(false); return }

    async function load() {
      if (!supabase) {
        await new Promise((r) => setTimeout(r, 600))
        setResumen(MOCK_RESUMEN)
        setLoading(false)
        return
      }

      try {
        const data = await leerResumenDiario(mayorId)
        setResumen(data)
      } catch (err) {
        setError(err.message)
      }
      setLoading(false)
    }

    load()
  }, [mayorId])

  return { resumen, loading, error }
}
