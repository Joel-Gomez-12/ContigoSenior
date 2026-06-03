export default function InputField({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
  type      = 'text',
  inputMode,
  hint,
  warning,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-ink" htmlFor={name}>
        {label}
        {required && <span className="text-gold ml-1">*</span>}
      </label>

      {hint && <p className="text-xs text-inkSoft leading-snug">{hint}</p>}

      <input
        id={name}
        name={name}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
        className={[
          'w-full rounded-xl border bg-white px-4 py-3.5 text-base text-ink',
          'placeholder:text-inkSoft/50 transition',
          'focus:outline-none focus:ring-2 focus:border-gold focus:ring-gold/30',
          warning ? 'border-amber-400 ring-1 ring-amber-200' : 'border-gray-200',
        ].join(' ')}
      />

      {warning && (
        <p className="text-xs text-amber-600 leading-snug">{warning}</p>
      )}
    </div>
  )
}
