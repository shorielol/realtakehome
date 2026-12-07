import type { Bracket } from '../data/tax-tables.ts'
import type { CurrencyCode } from '../engine/types.ts'
import { formatMoney } from '../lib/format.ts'

interface BracketTableProps {
  caption: string
  brackets: readonly Bracket[]
  currency: CurrencyCode
}

export function BracketTable({ caption, brackets, currency }: BracketTableProps) {
  return (
    <table className="w-full text-[13px]">
      <caption className="pb-1.5 text-left font-medium">{caption}</caption>
      <tbody className="numeric">
        {brackets.map(({ upTo, rate }, index) => {
          const from = brackets[index - 1]?.upTo ?? 0
          return (
            <tr key={upTo} className="border-t border-line">
              <td className="py-1 text-soft">
                {upTo === Infinity ? `Above ${formatMoney(from, currency)}` : `${formatMoney(from, currency)} to ${formatMoney(upTo, currency)}`}
              </td>
              <td className="py-1 text-right">{Number((rate * 100).toFixed(3))}%</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
