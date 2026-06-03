import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { isConfigured } from '../../lib/supabaseClient'

// Protege rutas que requieren sesión activa.
// Si Supabase no está configurado (modo dev), deja pasar siempre.
export default function AuthGuard({ children }) {
  const { user, loading } = useAuth()

  if (!isConfigured) return children

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream">
        <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}
