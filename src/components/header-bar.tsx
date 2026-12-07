import { BookOpen, Link2 } from 'lucide-react'
import type { CurrencyCode } from '../engine/types.ts'
import { CURRENCY_SYMBOLS } from '../lib/format.ts'

const ANCHORS: readonly CurrencyCode[] = ['INR', 'EUR', 'GBP', 'USD', 'SGD']

interface HeaderBarProps {
  anchor: CurrencyCode
  onAnchorChange: (anchor: CurrencyCode) => void
  onOpenMethodology: () => void
  onCopyLink: () => void
}

export function HeaderBar({ anchor, onAnchorChange, onOpenMethodology, onCopyLink }: HeaderBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
      <div className="mr-auto">
        <h1 className="font-display text-xl font-bold tracking-tight">RealTakeHome</h1>
        <p className="text-[13px] text-soft">Compare job offers by what you keep</p>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-soft">
        Show totals in
        <select
          value={anchor}
          onChange={(event) => onAnchorChange(event.target.value as CurrencyCode)}
          className="numeric h-9 rounded-md border border-line bg-raised px-2 text-ink"
        >
          {ANCHORS.map((currency) => (
            <option key={currency} value={currency}>
              {currency} {CURRENCY_SYMBOLS[currency]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onOpenMethodology}
          className="flex h-9 items-center gap-2 rounded-md border border-line px-3 text-[13px] font-medium hover:bg-raised"
        >
          <BookOpen size={15} aria-hidden />
          <span>
            <span className="hidden sm:inline">Tax & PPP </span>methodology
          </span>
        </button>
        <button
          type="button"
          onClick={onCopyLink}
          className="flex h-9 items-center gap-2 rounded-md bg-ink px-3 text-[13px] font-semibold text-surface hover:bg-zinc-300"
        >
          <Link2 size={15} aria-hidden />
          <span>
            Copy <span className="hidden sm:inline">shareable </span>link
          </span>
        </button>
      </div>
    </header>
  )
}
