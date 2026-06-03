// Web Speech API quirks:
//   - Chrome/Android: requiere HTTPS en producción para SpeechRecognition
//   - iOS Safari: SpeechRecognition disponible desde iOS 16.4, pero intermitente
//   - Firefox: sin soporte nativo (sin flag)
//   - SpeechSynthesis en iOS: debe dispararse desde un gesto directo del usuario
import { useState, useCallback, useRef, useEffect } from 'react'

const ERROR_MESSAGES = {
  'not-allowed':   'Permiso de micrófono denegado. Ve a Ajustes para activarlo.',
  'no-speech':     'No se detectó voz. Habla más cerca del micrófono.',
  'network':       'Sin conexión. Comprueba tu internet.',
  'audio-capture': 'No se encontró micrófono en este dispositivo.',
  'aborted':       null, // desencadenado por stopListening(), no es error de usuario
}

export function useVoice() {
  const [isListening, setIsListening]   = useState(false)
  const [isSpeaking, setIsSpeaking]     = useState(false)
  const [transcript, setTranscript]     = useState('')
  const [error, setError]               = useState(null)

  const recognitionRef = useRef(null)

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setError('Tu dispositivo no admite reconocimiento de voz.')
      return
    }

    // Cancela síntesis antes de escuchar para evitar solapamiento
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)

    const recognition = new SR()
    recognition.lang             = 'es-ES'
    recognition.continuous       = false
    recognition.interimResults   = false
    recognition.maxAlternatives  = 1

    recognition.onstart  = () => { setIsListening(true); setError(null); setTranscript('') }
    recognition.onresult = (e) => setTranscript(e.results[0][0].transcript)
    recognition.onerror  = (e) => {
      const msg = ERROR_MESSAGES[e.error]
      if (msg !== undefined) setError(msg)
      setIsListening(false)
    }
    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      setError('No se pudo iniciar el micrófono.')
    }
  }, [])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }, [])

  const speak = useCallback((text, { rate = 0.88, pitch = 1.05 } = {}) => {
    if (!window.speechSynthesis) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang  = 'es-ES'
    utterance.rate  = rate
    utterance.pitch = pitch

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend   = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    // iOS fix: speechSynthesis a veces queda en pausa y necesita resume
    if (window.speechSynthesis.paused) window.speechSynthesis.resume()
    window.speechSynthesis.speak(utterance)
  }, [])

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)
  }, [])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  return { isListening, isSpeaking, transcript, error, startListening, stopListening, speak, stopSpeaking }
}
