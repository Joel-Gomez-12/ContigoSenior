import { Lock } from 'lucide-react'

export default function TextAreaField({
  label,
  name,
  value,
  onChange,
  placeholder,
  rows      = 4,
  hint,
  sensitive = false,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-ink" htmlFor={name}>
        {label}
      </label>

      {hint && <p className="text-xs text-inkSoft leading-snug">{hint}</p>}

      {sensitive && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
          <Lock size={14} className="text-amber-500 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-700 leading-snug">
            Esta información es confidencial. Solo la usa María para conversar;
            nunca aparece en resúmenes familiares.
          </p>
        </div>
      )}

      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
        className={[
          'w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5',
          'text-base text-ink placeholder:text-inkSoft/50 resize-none transition',
          'focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold',
        ].join(' ')}
      />
    </div>
  )
}
