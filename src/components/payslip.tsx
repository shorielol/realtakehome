import { CHART_COLORS } from '../charts/theme.ts'
import type { OfferResult } from '../engine/offer-evaluator.ts'
import type { CurrencyCode } from '../engine/types.ts'
import { formatMoney, formatPercent } from '../lib/format.ts'

const MONTHS = 12

interface RowProps {
  label: string
  yearly: number
  currency: CurrencyCode
  tone?: 'total' | 'deduction'
}

function Row({ label, yearly, currency, tone = 'total' }: RowProps) {
  const isDeduction = tone === 'deduction'
  return (
    <tr className={isDeduction ? 'text-soft' : 'font-medium'}>
      <th scope="row" className={`py-1 pr-2 text-left text-[13px] font-[inherit] ${isDeduction ? 'pl-3' : ''}`}>
        {label}
      </th>
      {[yearly / MONTHS, yearly].map((amount, index) => (
        <td
          key={index === 0 ? 'month' : 'year'}
          className={`numeric py-1 pl-3 text-right text-[13px] whitespace-nowrap ${isDeduction ? 'text-loss-ink' : ''}`}
        >
          {formatMoney(isDeduction ? -amount : amount, currency)}
        </td>
      ))}
    </tr>
  )
}

/** Where each unit of gross pay goes, on one line. */
function PayStrip({ result }: { result: OfferResult }) {
  const { tax, monthlyCosts, monthlySurplus } = result
  const segments = [
    { name: 'tax', value: tax.totalTax, color: CHART_COLORS.tax },
    { name: 'retirement', value: tax.retirement, color: CHART_COLORS.gross },
    { name: 'living', value: Math.min(monthlyCosts * MONTHS, tax.netTakeHome), color: CHART_COLORS.living },
    { name: 'surplus', value: Math.max(0, monthlySurplus * MONTHS), color: CHART_COLORS.surplus },
  ].filter((segment) => segment.value > 0)
  return (
    <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-field">
      {segments.map(({ name, value, color }) => (
        <span key={name} className="strip-segment basis-0" style={{ flexGrow: value / tax.gross, background: color }} />
      ))}
    </div>
  )
}

interface PayslipProps {
  result: OfferResult
  anchor: CurrencyCode
}

export function Payslip({ result, anchor }: PayslipProps) {
  const { currency, monthlyCosts, monthlySurplus, monthlySurplusAnchor, savingsRate, tax } = result
  const isShort = monthlySurplus < 0
  return (
    <>
      <div className="px-5 pb-4">
        <PayStrip result={result} />
        <table className="mt-3 w-full">
          <thead>
            <tr className="text-xs text-zinc-500">
              <th scope="col" className="text-left font-normal">
                <span className="sr-only">Item</span>
              </th>
              <th scope="col" className="text-right font-normal">
                Month
              </th>
              <th scope="col" className="text-right font-normal">
                Year
              </th>
            </tr>
          </thead>
          <tbody>
            <Row label="Gross pay" yearly={tax.gross} currency={currency} />
            {tax.lines.map((line) => (
              <Row key={line.label} label={line.label} yearly={line.amount} currency={currency} tone="deduction" />
            ))}
            <Row label="Take-home" yearly={tax.netTakeHome} currency={currency} />
            <Row label="Living costs" yearly={monthlyCosts * MONTHS} currency={currency} tone="deduction" />
          </tbody>
        </table>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Tax takes <span className="numeric">{formatPercent(tax.effectiveRate)}</span> of gross.{' '}
          {tax.notes.map((note) => `${note} `)}
        </p>
      </div>
      <div className="tear-line" />
      <div className="px-5 pt-4 pb-5" data-testid="stub">
        <p className="text-[13px] text-soft">{isShort ? 'You fall short by' : 'You keep'}</p>
        <p className={`numeric text-[32px] leading-tight font-medium ${isShort ? 'text-loss-ink' : 'text-gain-ink'}`}>
          {formatMoney(Math.abs(monthlySurplus), currency)}
          <span className="font-sans text-sm font-normal text-soft"> a month</span>
        </p>
        <p className="numeric mt-1 text-[13px] text-soft">
          {currency === anchor ? '' : `${formatMoney(monthlySurplusAnchor, anchor)} · `}
          {formatPercent(savingsRate)} of take-home
        </p>
      </div>
    </>
  )
}
