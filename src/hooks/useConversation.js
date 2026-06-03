import { useState, useCallback, useRef } from 'react'

const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const MAX_TURNS         = 20

const MOCK_REPLIES = [
  '¡Qué alegría que me cuentes eso! ¿Y cómo te sentiste?',
  'Eso me parece muy interesante. Cuéntame más, por favor.',
  'Me alegra escucharte. ¿Lo disfrutaste mucho?',
  'Qué bonito recuerdo. ¿Con quién estabas en ese momento?',
  'Eso suena maravilloso. ¿Es algo que haces a menudo?',
  'Qué bien. Oye, ¿y cómo tienes el día de hoy?',
]

// Convierte el historial interno {role:'mayor'|'maria', text} al formato
// que espera la Edge Function (y Claude): {role:'user'|'assistant', content}
function toClaudeHistory(messages) {
  return messages.map((m) => ({
    role:    m.role === 'mayor' ? 'user' : 'assistant',
    content: m.text,
  }))
}

// Llama a la Edge Function /converse.
// Devuelve { reply, conversacion_id } o lanza en caso de error.
async function callEdgeFunction({ mayorId, conversacionId, userText, history }) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    await new Promise((r) => setTimeout(r, 700))
    if (userText === '__init__') return { reply: '¡Hola! Qué alegría tenerte aquí. ¿Cómo has dormido esta noche?', conversacion_id: null }
    return { reply: MOCK_REPLIES[Math.floor(Math.random() * MOCK_REPLIES.length)], conversacion_id: conversacionId }
  }

  const res = await fetch(`${SUPABASE_URL}/functions/v1/converse`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization:  `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      mayor_id:        mayorId,
      conversacion_id: conversacionId ?? null,
      user_text:       userText,
      history:         toClaudeHistory(history),
    }),
  })

  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return await res.json()   // { reply, conversacion_id }
}

export function useConversation() {
  const [messages,  setMessages]  = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [turnCount, setTurnCount] = useState(0)

  const messagesRef     = useRef([])
  // conversacionId persiste entre turnos de la misma sesión
  const conversacionRef = useRef(null)

  const appendMessage = useCallback((msg) => {
    messagesRef.current = [...messagesRef.current, msg]
    setMessages([...messagesRef.current])
  }, [])

  const startSession = useCallback(async () => {
    conversacionRef.current = null
    messagesRef.current     = []
    setMessages([])
    setTurnCount(0)
    setIsLoading(true)

    const mayorId = localStorage.getItem('mayor_id')

    try {
      const { reply, conversacion_id } = await callEdgeFunction({
        mayorId,
        conversacionId: null,
        userText:       '__init__',
        history:        [],
      })
      conversacionRef.current = conversacion_id
      appendMessage({ role: 'maria', text: reply })
      return reply
    } catch {
      const fallback = '¡Hola! Qué alegría tenerte aquí. ¿Cómo estás hoy?'
      appendMessage({ role: 'maria', text: fallback })
      return fallback
    } finally {
      setIsLoading(false)
    }
  }, [appendMessage])

  const sendTurn = useCallback(async (userText) => {
    if (!userText?.trim()) return null

    setIsLoading(true)
    // Snapshot antes de añadir el mensaje del mayor para no enviarlo como historial
    const historySnapshot = messagesRef.current
    appendMessage({ role: 'mayor', text: userText })

    const mayorId = localStorage.getItem('mayor_id')

    try {
      const { reply, conversacion_id } = await callEdgeFunction({
        mayorId,
        conversacionId: conversacionRef.current,
        userText,
        history:        historySnapshot,
      })
      conversacionRef.current = conversacion_id
      appendMessage({ role: 'maria', text: reply })
      setTurnCount((c) => c + 1)
      return reply
    } catch {
      return null
    } finally {
      setIsLoading(false)
    }
  }, [appendMessage])

  return { messages, isLoading, turnCount, maxTurns: MAX_TURNS, startSession, sendTurn }
}
