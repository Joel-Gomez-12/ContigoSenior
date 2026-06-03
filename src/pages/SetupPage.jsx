import { useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'

// Ruta: /setup?id=UUID&nombre=Carmen
// El cuidador genera este enlace desde TabAjustes y lo abre en el dispositivo del mayor.
// Guarda el mayor_id en localStorage y redirige a la app del mayor.
export default function SetupPage() {
  const [searchParams] = useSearchParams()
  const navigate       = useNavigate()

  const id     = searchParams.get('id')
  const nombre = searchParams.get('nombre')

  useEffect(() => {
    if (!id) return

    localStorage.setItem('mayor_id', id)
    if (nombre) localStorage.setItem('mayor_nombre', decodeURIComponent(nombre))

    navigate('/', { replace: true })
  }, [id, nombre, navigate])

  if (!id) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-cream px-8 text-center">
        <div className="text-5xl mb-4">🔗</div>
        <h2 className="font-serif text-xl text-navy font-bold mb-2">Enlace no válido</h2>
        <p className="text-sm text-inkSoft leading-snug">
          Pide a tu familiar que te envíe de nuevo el enlace de configuración.
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-navyDark">
      <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
