import { useState, useEffect, useCallback } from 'react'
import { supabase, leerAlertas, marcarAlertaAtendida } from '../lib/supabaseClient'

const MOCK_ALERTAS = [
  {
    id:         'a1',
    nivel:      'urgente',
    categoria:  'salud',
    detalle:    'Mencionó que le duele la rodilla más de lo habitual y que le cuesta subir escaleras.',
    atendida:   false,
    created_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  {
    id:         'a2',
    nivel:      'seguimiento',
    categoria:  'emocional',
    detalle:    'Expresó sentirse sola algunos momentos de la tarde, especialmente cuando oscurece.',
    atendida:   false,
    created_at: new Date(Date.now() - 5 * 3_600_000).toISOString(),
  },
  {
    id:         'a3',
    nivel:      'seguimiento',
    categoria:  'familia',
    detalle:    'Preguntó varias veces por qué Andrés no ha llamado esta semana.',
    atendida:   true,
    created_at: new Date(Date.now() - 26 * 3_600_000).toISOString(),
  },
]

function sortAlertas(arr) {
  return [...arr].sort((a, b) => {
    // urgentes primero, luego seguimiento; dentro de cada grupo por fecha desc
    if (a.nivel === 'urgente' && b.nivel !== 'urgente') return -1
    if (a.nivel !== 'urgente' && b.nivel === 'urgente') return 1
    return new Date(b.created_at) - new Date(a.created_at)
  })
}

export function useAlertas(mayorId) {
  const [alertas, setAlertas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!mayorId) { setLoading(false); return }

    async function load() {
      if (!supabase) {
        await new Promise((r) => setTimeout(r, 500))
        setAlertas(sortAlertas(MOCK_ALERTAS))
        setLoading(false)
        return
      }

      const data = await leerAlertas(mayorId).catch(() => null)
      if (data) setAlertas(sortAlertas(data))
      setLoading(false)
    }

    load()

    if (!supabase) return

    // Nombre único por montaje para evitar conflicto con React Strict Mode
    const channel = supabase
      .channel(`alertas-${mayorId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'alertas', filter: `mayor_id=eq.${mayorId}` },
        (payload) => {
          setAlertas((prev) => {
            if (prev.some((a) => a.id === payload.new.id)) return prev
            return sortAlertas([payload.new, ...prev])
          })
        },
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [mayorId])

  const marcarAtendida = useCallback(async (alertaId) => {
    // Update optimista
    setAlertas((prev) =>
      prev.map((a) => (a.id === alertaId ? { ...a, atendida: true } : a)),
    )

    await marcarAlertaAtendida(alertaId).catch(() => {
      setAlertas((prev) =>
        prev.map((a) => (a.id === alertaId ? { ...a, atendida: false } : a)),
      )
    })
  }, [])

  const pendientes = alertas.filter((a) => !a.atendida).length

  return { alertas, loading, pendientes, marcarAtendida }
}
