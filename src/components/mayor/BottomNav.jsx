import { Mic, PhoneCall, Users, ClipboardList } from 'lucide-react'

const TABS = [
  { id: 'hablar',  label: 'Hablar',  Icon: Mic },
  { id: 'familia', label: 'Familia', Icon: PhoneCall },
  { id: 'amigos',  label: 'Amigos',  Icon: Users },
  { id: 'tudia',   label: 'Tu día',  Icon: ClipboardList },
]

export default function BottomNav({ active, onChange }) {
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
            <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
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
