import { useId, type CSSProperties, type ReactNode } from 'react'

interface ParamSliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  valueText: string
  onChange: (value: number) => void
  /** Replaces the plain value, for example with an editable field. */
  children?: ReactNode
}

export function ParamSlider({ label, value, min, max, step, valueText, onChange, children }: ParamSliderProps) {
  const id = useId()
  const filled = max > min ? ((Math.min(Math.max(value, min), max) - min) / (max - min)) * 100 : 0
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-soft">
          {label}
        </label>
        {children ?? <span className="numeric text-[13px]">{valueText}</span>}
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        style={{ '--filled': `${filled}%` } as CSSProperties}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  )
}
