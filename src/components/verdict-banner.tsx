import { Check } from 'lucide-react'
import { offerColor } from '../charts/theme.ts'
import { getCity } from '../data/cities.ts'
import type { OfferResult } from '../engine/offer-evaluator.ts'
import type { OfferInput, ProjectionSettings } from '../engine/types.ts'
import { offerNames, type SalaryMatch, type Verdict } from '../engine/verdict.ts'
import { formatCompact, formatMoney } from '../lib/format.ts'

interface VerdictBannerProps {
  offers: readonly OfferInput[]
  results: readonly OfferResult[]
  settings: ProjectionSettings
  verdict: Verdict
}

function matchSentence(match: SalaryMatch, offer: OfferInput, name: string): string {
  const { currency } = getCity(offer.city)
  const money = (amount: number) => formatMoney(Math.ceil(amount), currency)
  const { grossForCash, grossForLifestyle } = match
  if (grossForCash !== null && grossForLifestyle !== null) {
    return `${name} would have to pay ${money(grossForCash)} gross to leave you the same cash, and ${money(grossForLifestyle)} to buy the same lifestyle.`
  }
  if (grossForCash !== null) return `${name} would have to pay ${money(grossForCash)} gross to leave you the same cash.`
  return `${name} would have to pay ${money(grossForLifestyle ?? 0)} gross to buy the same lifestyle.`
}

export function VerdictBanner({ offers, results, settings, verdict }: VerdictBannerProps) {
  const names = offerNames(offers)
  const { anchor, horizonYears } = settings
  // With three offers the lifestyle salaries make the paragraph too long to read.
  const matches =
    offers.length === 2
      ? verdict.matches
      : verdict.matches.filter((match) => match.grossForCash !== null).map((match) => ({ ...match, grossForLifestyle: null }))
  const measures = [
    {
      label: 'Cash left each month',
      winner: verdict.winners.cash,
      values: results.map((result) => formatMoney(result.monthlySurplusAnchor, anchor)),
    },
    {
      label: `What pay buys, ${names[0]} = 100`,
      winner: verdict.winners.lifestyle,
      values: results.map((result) => result.lifestyleIndex.toFixed(0)),
    },
    {
      label: horizonYears === 1 ? 'Wealth after 1 year' : `Wealth after ${horizonYears} years`,
      winner: verdict.winners.wealth,
      values: results.map((result) => formatCompact(result.finalWealthAnchor, anchor)),
    },
  ]

  return (
    <section aria-label="Verdict" className={`grid grid-cols-1 gap-x-12 gap-y-6 py-8 ${
        offers.length === 2
          ? 'lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center'
          : 'xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center'
      }`}>
      <div aria-live="polite">
        <h2 className="font-display max-w-[26ch] text-3xl leading-[1.12] font-bold tracking-tight text-balance sm:text-[40px]" data-testid="headline">
          {verdict.headline}
        </h2>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-pretty text-soft">
          {verdict.details.join(' ')}{' '}
          {matches.map((match) => `${matchSentence(match, offers[match.offerIndex]!, names[match.offerIndex]!)} `)}
        </p>
      </div>
      <div className="-mx-4 min-w-0 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-line text-[13px]">
              <th scope="col">
                <span className="sr-only">Measure</span>
              </th>
              {names.map((name, index) => (
                <th key={name} scope="col" className="pb-2 pl-6 text-right font-medium whitespace-nowrap">
                  <span aria-hidden className="mr-2 inline-block size-2 rounded-full" style={{ background: offerColor(index) }} />
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {measures.map(({ label, values, winner }) => (
              <tr key={label} className="border-b border-line last:border-0">
                <th scope="row" className="py-3 text-left text-[13px] font-normal text-soft">
                  {label}
                </th>
                {values.map((value, index) => {
                  const isWinner = winner === index
                  return (
                    <td key={names[index]} className={`numeric py-3 pl-6 text-right text-lg whitespace-nowrap ${isWinner ? 'font-semibold text-gain-ink' : 'text-ink'}`}>
                      {isWinner ? <Check size={16} aria-label="Best" className="mr-1.5 inline -translate-y-px" /> : null}
                      {value}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
