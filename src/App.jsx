import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppMayor      from './pages/AppMayor'
import PortalFamilia from './pages/PortalFamilia'
import PortalAmigos  from './pages/PortalAmigos'
import PanelCuidador from './pages/PanelCuidador'
import LoginPage     from './pages/LoginPage'
import SetupPage     from './pages/SetupPage'
import InvitePage    from './pages/InvitePage'
import AuthGuard     from './components/auth/AuthGuard'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen w-full max-w-[430px] mx-auto relative overflow-x-hidden">
        <Routes>
          {/* App del mayor — sin auth (el dispositivo se configura con /setup) */}
          <Route path="/"               element={<AppMayor />} />

          {/* Enlace de invitación inteligente — pregunta quién eres */}
          <Route path="/invite"         element={<InvitePage />} />

          {/* Configuración del dispositivo del mayor */}
          <Route path="/setup"          element={<SetupPage />} />

          {/* Portales de onboarding — accesibles sin auth (se comparten por enlace) */}
          <Route path="/familia"        element={<PortalFamilia />} />
          <Route path="/familia/amigos" element={<PortalAmigos />} />

          {/* Autenticación del cuidador */}
          <Route path="/login"          element={<LoginPage />} />

          {/* Panel del cuidador — requiere sesión */}
          <Route path="/cuidador"       element={<AuthGuard><PanelCuidador /></AuthGuard>} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
