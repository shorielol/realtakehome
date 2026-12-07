interface Option<T extends string | number> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string | number> {
  label: string
  options: readonly Option<T>[]
  /** Null when the offers disagree, so nothing is selected. */
  value: T | null
  onChange: (value: T) => void
  isLabelHidden?: boolean
}

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  isLabelHidden = false,
}: SegmentedControlProps<T>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <span className={isLabelHidden ? 'sr-only' : 'text-[13px] text-soft'}>{label}</span>
      <div role="group" aria-label={label} className="inline-flex rounded-md border border-line bg-surface p-0.5">
        {options.map((option) => {
          const isSelected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(option.value)}
              className={`min-h-7 rounded px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                isSelected ? 'bg-ink text-surface' : 'text-soft hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
