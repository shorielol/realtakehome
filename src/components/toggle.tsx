interface ToggleProps {
  label: string
  hint?: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}

export function Toggle({ label, hint, isOn, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
      className="flex min-h-7 w-full items-center justify-between gap-3 text-left"
    >
      <span className="text-[13px] text-soft">
        {label}
        {hint ? <span className="block text-xs text-zinc-500">{hint}</span> : null}
      </span>
      <span className={`relative h-[18px] w-8 shrink-0 rounded-full transition-colors ${isOn ? 'bg-ink' : 'bg-zinc-700'}`}>
        <span
          className={`absolute top-0.5 left-0.5 size-3.5 rounded-full transition-transform ${
            isOn ? 'translate-x-3.5 bg-surface' : 'bg-zinc-300'
          }`}
        />
      </span>
    </button>
  )
}
