import type { OfferResult } from '../engine/offer-evaluator.ts'
import type { CurrencyCode } from '../engine/types.ts'
import { formatMoney } from '../lib/format.ts'

interface YearlyTableProps {
  names: readonly string[]
  results: readonly OfferResult[]
  anchor: CurrencyCode
}

const HEADINGS = ['Year', 'Gross', 'Tax', 'Take-home', 'Living costs', 'Surplus', 'Net worth']

/** Every number behind the wealth chart. Cash flows stay in the currency the job pays. */
export function YearlyTable({ names, results, anchor }: YearlyTableProps) {
  return (
    <details className="rounded-xl border border-line bg-raised">
      <summary className="px-5 py-3 text-[13px] font-medium">Year-by-year figures</summary>
      <div className="space-y-6 overflow-x-auto px-5 pb-5">
        {results.map((result, index) => {
          const locked = result.projection.years.at(-1)?.lockedRetirement ?? 0
          return (
            <table key={names[index]} className="w-full min-w-[720px] text-[13px]">
              <caption className="pb-2 text-left font-medium">
                {names[index]}
                {locked > 0 ? (
                  <span className="font-normal text-soft"> plus {formatMoney(locked, result.currency)} locked in your pension account</span>
                ) : null}
              </caption>
              <thead>
                <tr className="border-b border-line text-soft">
                  {HEADINGS.map((heading) => (
                    <th key={heading} scope="col" className="py-1.5 pl-3 text-right font-normal first:pl-0 first:text-left">
                      {heading === 'Net worth' ? `Net worth, ${anchor}` : heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="numeric">
                {result.projection.years.slice(1).map((year) => (
                  <tr key={year.year} className="border-b border-line last:border-0">
                    <th scope="row" className="py-1.5 text-left font-normal">
                      {year.year}
                    </th>
                    {[year.gross, year.tax, year.net, year.livingCosts, year.surplus].map((amount, column) => (
                      <td key={HEADINGS[column + 1]} className="py-1.5 pl-3 text-right">
                        {formatMoney(amount, result.currency)}
                      </td>
                    ))}
                    <td className="py-1.5 pl-3 text-right font-medium">{formatMoney(year.wealthAnchor, anchor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        })}
      </div>
    </details>
  )
}
