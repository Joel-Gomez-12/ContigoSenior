import { Home, Users, MessageCircle, Settings } from 'lucide-react'

const TABS = [
  { id: 'hoy',             label: 'Inicio',          Icon: Home },
  { id: 'personas',        label: 'Personas',         Icon: Users },
  { id: 'conversaciones',  label: 'Conversaciones',   Icon: MessageCircle },
  { id: 'ajustes',         label: 'Ajustes',          Icon: Settings },
]

export default function BottomNavCuidador({ active, onChange, alertCount = 0 }) {
  return (
    <nav className="flex bg-white border-t border-gray-100 shrink-0">
      {TABS.map(({ id, label, Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`flex-1 flex flex-col items-center pt-3 pb-2 gap-0.5 transition-colors ${
              isActive ? 'text-navy' : 'text-inkSoft'
            }`}
          >
            <div className="relative">
              <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
              {id === 'hoy' && alertCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </div>
            <span className={`text-[11px] ${isActive ? 'font-semibold' : 'font-normal'}`}>
              {label}
            </span>
            <span className={`w-1 h-1 rounded-full mt-0.5 transition-opacity ${
              isActive ? 'bg-gold opacity-100' : 'opacity-0'
            }`} />
          </button>
        )
      })}
    </nav>
  )
}
