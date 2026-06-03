import { useEffect, useRef, useCallback } from 'react'
import { Mic } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useVoice } from '../../hooks/useVoice'
import { useConversation } from '../../hooks/useConversation'
import MariaAvatar from './MariaAvatar'

function StatusLine({ isListening, isSpeaking, isLoading, error }) {
  if (error)
    return <p className="text-red-400 text-sm text-center px-4 leading-snug">{error}</p>
  if (isListening)
    return <p className="text-green-400 text-sm text-center animate-pulse">Escuchando…</p>
  if (isLoading)
    return <p className="text-cream/60 text-sm text-center animate-pulse">María está pensando…</p>
  if (isSpeaking)
    return <p className="text-gold text-sm text-center animate-pulse">María está hablando…</p>
  return <p className="text-cream/35 text-sm text-center">Mantén el botón y habla con María</p>
}

export default function TabHablar() {
  const {
    isListening, isSpeaking, transcript, error,
    startListening, stopListening, speak,
  } = useVoice()

  const { isLoading, startSession, sendTurn } = useConversation()

  // Refs para acceder a la versión más reciente dentro de efectos con deps estables
  const sendTurnRef   = useRef(sendTurn)
  const speakRef      = useRef(speak)
  const lastTranscript = useRef('')

  useEffect(() => { sendTurnRef.current = sendTurn }, [sendTurn])
  useEffect(() => { speakRef.current    = speak    }, [speak])

  // Saludo inicial de María al montar el componente
  useEffect(() => {
    startSession().then((greeting) => {
      if (greeting) speakRef.current(greeting)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cuando el reconocimiento termina y hay un nuevo transcript, enviarlo
  useEffect(() => {
    if (!transcript || transcript === lastTranscript.current) return
    lastTranscript.current = transcript
    sendTurnRef.current(transcript).then((reply) => {
      if (reply) speakRef.current(reply)
    })
  }, [transcript])

  const navigate   = useNavigate()
  const isDisabled = isSpeaking || isLoading

  const handlePressStart = useCallback((e) => {
    e.preventDefault()
    if (isDisabled) return
    startListening()
  }, [isDisabled, startListening])

  const handlePressEnd = useCallback((e) => {
    e.preventDefault()
    if (isListening) stopListening()
  }, [isListening, stopListening])

  return (
    // bg-creamCard: si hay algún píxel de junta entre foto y tarjeta es del mismo color → invisible
    <div className="relative h-full overflow-hidden bg-creamCard">

      {/* Foto de María — se extiende ligeramente por debajo del inicio de la tarjeta
          para que las esquinas redondeadas de la tarjeta se vean sobre la foto */}
      <div className="absolute top-0 left-0 right-0 bottom-[36%]">
        <MariaAvatar className="w-full h-full" />
      </div>

      {/* Botones de cabecera — encima de la foto */}
      <div className="absolute top-4 left-4 right-4 flex justify-between z-10">
        <button
          onClick={() => navigate(-1)}
          className="bg-black/30 text-white/80 text-sm px-4 py-2 rounded-full backdrop-blur-sm active:opacity-70"
        >
          ← Atrás
        </button>
        <button className="bg-black/30 text-white/80 text-sm px-4 py-2 rounded-full backdrop-blur-sm flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          EN LÍNEA
        </button>
      </div>

      {/* Tarjeta inferior — se superpone sobre la foto con sus esquinas redondeadas */}
      <div className="absolute bottom-0 left-0 right-0 bg-creamCard rounded-t-[2rem] px-6 pt-7 pb-8">
        <div className="flex flex-col items-center gap-3">
          <h2 className="font-serif text-[2rem] text-navy font-semibold leading-tight">María</h2>
          <p className="text-sm text-[#5b8aaa] font-medium">
            Tu compañera cercana · Estoy aquí contigo
          </p>

          {/* Botón de voz */}
          <div className="relative mt-1">
            {/* Anillos de pulso cuando está escuchando */}
            {isListening && (
              <>
                <span className="absolute inset-[-6px] rounded-full bg-green-400/20 animate-ping" />
                <span className="absolute inset-[-14px] rounded-full bg-green-400/10 animate-ping [animation-delay:200ms]" />
              </>
            )}
            <button
              onPointerDown={handlePressStart}
              onPointerUp={handlePressEnd}
              onPointerLeave={handlePressEnd}
              disabled={isDisabled}
              className={[
                'w-[156px] h-[156px] rounded-full flex flex-col items-center justify-center gap-1',
                'select-none touch-none transition-all duration-150',
                isListening
                  ? 'bg-green-500 scale-105 shadow-[0_0_48px_rgba(34,197,94,0.45)]'
                  : isDisabled
                    ? 'bg-green-500/40 cursor-not-allowed'
                    : 'bg-green-500 shadow-lg active:scale-95',
              ].join(' ')}
            >
              <Mic size={42} className="text-white" strokeWidth={2.5} />
              <span className="text-white font-bold text-base tracking-widest">HABLAR</span>
              <span className="text-white/75 text-[11px]">Mantén pulsado</span>
            </button>
          </div>

          <StatusLine
            isListening={isListening}
            isSpeaking={isSpeaking}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </div>
  )
}
