import { getCity } from '../data/cities.ts'
import { convert } from './currency.ts'
import { cityPppRate, totalExpenses } from './ppp-baskets.ts'
import { computeTax } from './tax-engine.ts'
import type { CurrencyCode, OfferInput, ProjectionSettings, TaxBreakdown } from './types.ts'
import { projectWealth, type WealthProjection } from './wealth-projector.ts'

const MONTHS = 12

export interface OfferResult {
  currency: CurrencyCode
  tax: TaxBreakdown
  monthlyNet: number
  monthlyCosts: number
  monthlySurplus: number
  monthlySurplusAnchor: number
  /** Surplus as a share of take-home pay. */
  savingsRate: number
  /** What the monthly take-home is worth in the first offer's city, in that city's currency. */
  homeEquivalentNet: number
  /** Purchasing power of take-home pay, with the first offer at 100. */
  lifestyleIndex: number
  projection: WealthProjection
  finalWealthAnchor: number
}

function firstYearTax(offer: OfferInput): TaxBreakdown {
  return computeTax(getCity(offer.city).jurisdiction, {
    baseSalary: offer.baseSalary,
    bonus: offer.includeBonus ? offer.bonus : 0,
    options: offer.tax,
    year: 1,
    inflation: offer.inflation,
  })
}

function evaluateOffer(offer: OfferInput, home: OfferInput, homeNet: number, settings: ProjectionSettings): OfferResult {
  const { currency } = getCity(offer.city)
  const tax = firstYearTax(offer)
  const monthlyNet = tax.netTakeHome / MONTHS
  const monthlyCosts = totalExpenses(offer.expenses)
  const monthlySurplus = monthlyNet - monthlyCosts
  const homeEquivalentNet = monthlyNet * cityPppRate(offer.city, home.city)
  const projection = projectWealth(offer, settings)
  return {
    currency,
    tax,
    monthlyNet,
    monthlyCosts,
    monthlySurplus,
    monthlySurplusAnchor: convert(monthlySurplus, currency, settings.anchor),
    savingsRate: monthlyNet > 0 ? monthlySurplus / monthlyNet : 0,
    homeEquivalentNet,
    lifestyleIndex: homeNet > 0 ? (100 * homeEquivalentNet) / homeNet : 0,
    projection,
    finalWealthAnchor: projection.years.at(-1)?.wealthAnchor ?? 0,
  }
}

/** The first offer is the home offer: it sets the lifestyle index at 100. */
export function evaluateOffers(offers: readonly OfferInput[], settings: ProjectionSettings): readonly OfferResult[] {
  const home = offers[0]
  if (!home) return []
  const homeNet = firstYearTax(home).netTakeHome / MONTHS
  return offers.map((offer) => evaluateOffer(offer, home, homeNet, settings))
}

const SCAN_START = 1_000
const SCAN_LIMIT = 1e10
const SCAN_STEP = 1.03
const BISECTIONS = 60

/** Lowest base salary at which `netOf` reaches the target. Scans first because take-home can dip at tax thresholds. */
function solveBase(netOf: (base: number) => number, target: number): number | null {
  let low = 0
  let high = SCAN_START
  while (netOf(high) < target) {
    low = high
    high *= SCAN_STEP
    if (high > SCAN_LIMIT) return null
  }
  for (let step = 0; step < BISECTIONS; step += 1) {
    const middle = (low + high) / 2
    if (netOf(middle) < target) low = middle
    else high = middle
  }
  return high
}

const netForBase = (offer: OfferInput) => (base: number) =>
  firstYearTax({ ...offer, baseSalary: base }).netTakeHome / MONTHS

const withBonus = (offer: OfferInput, base: number | null): number | null =>
  base === null ? null : base + (offer.includeBonus ? offer.bonus : 0)

/** Total gross pay at which the offer leaves the target monthly surplus, its costs and bonus unchanged. */
export function grossToMatch(offer: OfferInput, anchor: CurrencyCode, targetSurplusAnchor: number): number | null {
  const targetNet = convert(targetSurplusAnchor, anchor, getCity(offer.city).currency) + totalExpenses(offer.expenses)
  return withBonus(offer, solveBase(netForBase(offer), targetNet))
}

/** Total gross pay at which take-home buys as much as `targetNet` does in the target city. */
export function grossToMatchLifestyle(offer: OfferInput, target: OfferInput, targetNet: number): number | null {
  return withBonus(offer, solveBase(netForBase(offer), targetNet * cityPppRate(target.city, offer.city)))
}
