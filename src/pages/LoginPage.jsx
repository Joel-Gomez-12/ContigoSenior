import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { isConfigured } from '../lib/supabaseClient'

function translateError(msg) {
  if (!msg) return 'Ha ocurrido un error. Inténtalo de nuevo.'
  if (msg.includes('Invalid login credentials'))   return 'Email o contraseña incorrectos.'
  if (msg.includes('Email not confirmed'))          return 'Confirma tu email antes de entrar.'
  if (msg.includes('User already registered'))      return 'Ya existe una cuenta con ese email.'
  if (msg.includes('Password should be at least'))  return 'La contraseña debe tener al menos 8 caracteres.'
  if (msg.includes('Unable to validate email'))     return 'El formato del email no es válido.'
  if (msg.includes('signup_disabled'))              return 'El registro está desactivado temporalmente.'
  return 'Ha ocurrido un error. Inténtalo de nuevo.'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { signIn, signUp } = useAuth()

  const [mode,     setMode]     = useState('login')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState(null)

  // Modo desarrollo: Supabase no configurado
  if (!isConfigured) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-cream px-8 text-center">
        <div className="text-5xl mb-4">🔧</div>
        <h2 className="font-serif text-2xl text-navy font-bold mb-2">Modo desarrollo</h2>
        <p className="text-sm text-inkSoft mb-8 leading-snug">
          Supabase no está configurado. Puedes navegar sin autenticación.
        </p>
        <button
          onClick={() => navigate('/cuidador')}
          className="bg-gold text-navy font-bold px-8 py-4 rounded-2xl text-lg active:opacity-75"
        >
          Entrar al panel
        </button>
      </div>
    )
  }

  const switchMode = (m) => { setMode(m); setError(null) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (mode === 'login') {
        await signIn(email, password)
        navigate('/cuidador', { replace: true })
      } else {
        await signUp(email, password)
        // Tras el registro → onboarding para configurar al mayor
        navigate('/familia', { replace: true })
      }
    } catch (err) {
      setError(translateError(err.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Cabecera */}
      <header className="bg-navyDark px-6 pt-14 pb-10 text-center">
        <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase mb-3">
          Contigo Senior
        </p>
        <h1 className="font-serif text-[2.2rem] font-bold text-cream leading-tight">
          {mode === 'login' ? 'Bienvenido de nuevo' : 'Crear cuenta'}
        </h1>
        <p className="text-cream/60 text-sm mt-2">
          {mode === 'login'
            ? 'Accede al panel de cuidador'
            : 'Configura la compañía de María para tu ser querido'}
        </p>
      </header>

      {/* Formulario */}
      <main className="flex-1 bg-cream px-6 pt-8 pb-10">
        {/* Toggle login / registro */}
        <div className="flex rounded-2xl bg-white p-1 mb-8 shadow-sm">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition ${
              mode === 'login' ? 'bg-navy text-cream shadow-sm' : 'text-inkSoft'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition ${
              mode === 'register' ? 'bg-navy text-cream shadow-sm' : 'text-inkSoft'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-ink">
              Email <span className="text-gold">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
            />
          </div>

          {/* Contraseña */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-ink">
              Contraseña <span className="text-gold">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null) }}
              placeholder="Mínimo 8 caracteres"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base text-ink placeholder:text-inkSoft/50 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {mode === 'register' && (
            <p className="text-xs text-inkSoft leading-snug px-1">
              Después de crear la cuenta te guiaremos para configurar el perfil de tu ser querido.
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-gold text-navy font-bold text-lg py-4 rounded-2xl active:opacity-75 disabled:opacity-40 transition"
          >
            {loading
              ? (mode === 'login' ? 'Entrando…' : 'Creando cuenta…')
              : (mode === 'login' ? 'Entrar' : 'Crear cuenta')}
          </button>
        </form>
      </main>
    </div>
  )
}
