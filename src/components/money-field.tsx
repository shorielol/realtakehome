import { useId, useState } from 'react'
import type { CurrencyCode } from '../engine/types.ts'
import { CURRENCY_SYMBOLS, formatMoney, parseAmount } from '../lib/format.ts'
import { LIMITS } from '../state/url-state.ts'

interface MoneyFieldProps {
  label: string
  value: number
  currency: CurrencyCode
  onChange: (value: number) => void
  size?: 'large' | 'small'
  isLabelHidden?: boolean
}

/** Keeps exactly what was typed while focused, and shows the grouped amount otherwise. */
export function MoneyField({ label, value, currency, onChange, size = 'small', isLabelHidden = false }: MoneyFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const symbol = CURRENCY_SYMBOLS[currency]
  const grouped = formatMoney(value, currency).slice(symbol.length)
  const isInvalid = draft !== null && parseAmount(draft) === null

  const handleChange = (text: string) => {
    setDraft(text)
    const amount = parseAmount(text)
    if (amount !== null) onChange(Math.min(amount, LIMITS.money.max))
  }

  return (
    <div className={size === 'large' ? 'block' : 'flex items-center justify-between gap-3'}>
      <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'text-[13px] text-soft'}>
        {label}
      </label>
      <div
        className={`flex items-baseline rounded-md border bg-field focus-within:border-zinc-400 ${
          isInvalid ? 'border-loss' : 'border-line'
        } ${size === 'large' ? 'mt-1.5 px-3 py-2' : 'w-32 px-2 py-1'}`}
      >
        <span aria-hidden className={`numeric text-soft ${size === 'large' ? 'text-xl' : 'text-[13px]'}`}>
          {symbol}
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={isInvalid}
          value={draft ?? grouped}
          onFocus={(event) => {
            setDraft(grouped)
            event.target.select()
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          onChange={(event) => handleChange(event.target.value)}
          className={`numeric w-full min-w-0 bg-transparent outline-none ${
            size === 'large' ? 'pl-1 text-2xl font-medium' : 'text-right text-[13px]'
          }`}
        />
      </div>
    </div>
  )
}
