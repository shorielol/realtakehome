import { getCity } from '../data/cities.ts'
import { convert } from './currency.ts'
import { totalExpenses } from './ppp-baskets.ts'
import { computeTax } from './tax-engine.ts'
import type { OfferInput, ProjectionSettings, YearlyProjection } from './types.ts'

const MONTHS = 12

export interface WealthProjection {
  /** Year 0 is the day the offer starts, after paying to relocate. */
  years: readonly YearlyProjection[]
  /** Net worth in the anchor currency at the end of every month, starting at month 0. */
  monthlyWealthAnchor: readonly number[]
}

function monthlyReturn(offer: OfferInput, settings: ProjectionSettings): number {
  const stated = 1 + settings.portfolioReturn / 100
  const annual = settings.returnBasis === 'real' ? stated * (1 + offer.inflation / 100) : stated
  return annual ** (1 / MONTHS) - 1
}

/** Pay, tax and costs for one year of the offer. */
function cashFlow(offer: OfferInput, year: number) {
  const growth = (1 + offer.salaryGrowth / 100) ** (year - 1)
  const prices = (1 + offer.inflation / 100) ** (year - 1)
  const tax = computeTax(getCity(offer.city).jurisdiction, {
    baseSalary: offer.baseSalary * growth,
    bonus: offer.includeBonus ? offer.bonus * growth : 0,
    options: offer.tax,
    year,
    inflation: offer.inflation,
  })
  const livingCosts = totalExpenses(offer.expenses) * MONTHS * prices
  return { tax, livingCosts, surplus: tax.netTakeHome - livingCosts }
}

/**
 * Each month the surplus is invested and the balance earns the monthly return. A shortfall is
 * carried at the same rate. The currency shock builds evenly and lands in full in the final month.
 */
export function projectWealth(offer: OfferInput, settings: ProjectionSettings): WealthProjection {
  const { currency } = getCity(offer.city)
  const rate = monthlyReturn(offer, settings)
  const totalMonths = settings.horizonYears * MONTHS
  const shock = currency === settings.anchor ? 1 : 1 + settings.fxShock / 100
  const toAnchor = (amount: number, month: number) =>
    convert(amount, currency, settings.anchor) * shock ** (month / totalMonths)

  let wealth = 0 - offer.relocationCost
  let lockedRetirement = 0
  const monthlyWealthAnchor = [toAnchor(wealth, 0)]
  const years: YearlyProjection[] = [
    {
      year: 0,
      gross: 0,
      tax: 0,
      net: 0,
      livingCosts: 0,
      surplus: 0,
      wealthLocal: wealth,
      wealthAnchor: toAnchor(wealth, 0),
      lockedRetirement,
      notes: [],
    },
  ]

  for (let year = 1; year <= settings.horizonYears; year += 1) {
    const { tax, livingCosts, surplus } = cashFlow(offer, year)
    const firstMonth = (year - 1) * MONTHS
    for (let month = firstMonth + 1; month <= firstMonth + MONTHS; month += 1) {
      wealth = wealth * (1 + rate) + surplus / MONTHS
      monthlyWealthAnchor.push(toAnchor(wealth, month))
    }
    lockedRetirement += tax.retirement
    years.push({
      year,
      gross: tax.gross,
      tax: tax.totalTax,
      net: tax.netTakeHome,
      livingCosts,
      surplus,
      wealthLocal: wealth,
      wealthAnchor: toAnchor(wealth, year * MONTHS),
      lockedRetirement,
      notes: tax.notes,
    })
  }
  return { years, monthlyWealthAnchor }
}

export interface Crossover {
  /** Years from the start, with the month interpolated. */
  year: number
  overtaker: 'first' | 'second'
}

/** The last time the lead changes hands between two monthly series, or null if it never does. */
export function findCrossover(first: readonly number[], second: readonly number[]): Crossover | null {
  let crossover: Crossover | null = null
  let lastLead = 0
  let lastLeadMonth = 0
  for (let month = 0; month < Math.min(first.length, second.length); month += 1) {
    const lead = first[month]! - second[month]!
    if (lead === 0) continue
    if (lastLead !== 0 && Math.sign(lead) !== Math.sign(lastLead)) {
      const fraction = lastLead / (lastLead - lead)
      crossover = {
        year: (lastLeadMonth + fraction * (month - lastLeadMonth)) / MONTHS,
        overtaker: lead > 0 ? 'first' : 'second',
      }
    }
    lastLead = lead
    lastLeadMonth = month
  }
  return crossover
}
