import { useState, useEffect } from 'react'
import BottomNavCuidador from '../components/cuidador/BottomNavCuidador'
import TabHoy            from '../components/cuidador/TabHoy'
import TabAlertas        from '../components/cuidador/TabAlertas'
import TabPersonas        from '../components/cuidador/TabPersonas'
import TabConversaciones  from '../components/cuidador/TabConversaciones'
import TabAjustes        from '../components/cuidador/TabAjustes'
import AddPersonSheet    from '../components/cuidador/AddPersonSheet'
import { useAlertas }    from '../hooks/useAlertas'
import { useAuth }       from '../hooks/useAuth'
import { obtenerMayorIdDeUsuario } from '../lib/supabaseClient'

export default function PanelCuidador() {
  const [activeTab,  setActiveTab]  = useState('hoy')
  const [sheetOpen,  setSheetOpen]  = useState(false)
  const [newPerson,  setNewPerson]  = useState(null)
  const [mayorId,    setMayorId]    = useState(localStorage.getItem('mayor_id') ?? undefined)

  const { user } = useAuth()

  // Si el mayorId no está en localStorage, lo resolvemos desde la BD usando la sesión del cuidador
  useEffect(() => {
    if (mayorId || !user) return

    obtenerMayorIdDeUsuario(user.id).then((id) => {
      if (id) {
        setMayorId(id)
        localStorage.setItem('mayor_id', id)
      }
    })
  }, [user, mayorId])

  // useAlertas al nivel del panel para que el badge esté disponible en el nav
  const { pendientes, alertas, marcarAtendida } = useAlertas(mayorId)

  const handleSavePerson = (persona) => {
    setNewPerson(persona)
  }

  return (
    // relative: ancla los elementos absolutos (sheet, overlay, modal de confirmación)
    <div className="relative flex flex-col h-screen overflow-hidden">
      <main className="flex-1 overflow-hidden relative">
        {/* Animación fade-in por tab */}
        <div key={activeTab} className="step-enter-forward h-full overflow-y-auto">
          {activeTab === 'hoy'     && <TabHoy mayorId={mayorId} user={user} alertas={alertas} onNavigate={setActiveTab} />}
          {activeTab === 'personas' && (
            <TabPersonas
              mayorId={mayorId}
              onAddPerson={() => setSheetOpen(true)}
              newPerson={newPerson}
            />
          )}
          {activeTab === 'conversaciones' && <TabConversaciones mayorId={mayorId} user={user} />}
          {activeTab === 'alertas'        && <TabAlertas mayorId={mayorId} />}
          {activeTab === 'ajustes' && <TabAjustes mayorId={mayorId} onNavigate={setActiveTab} />}
        </div>
      </main>

      <BottomNavCuidador
        active={activeTab}
        onChange={setActiveTab}
        alertCount={pendientes}
      />

      {/* Sheet de añadir persona — renderizado al nivel del panel para cubrir el nav */}
      <AddPersonSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={handleSavePerson}
      />
    </div>
  )
}
