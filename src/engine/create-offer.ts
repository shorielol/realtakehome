import { getCity, GROWTH_ASSUMPTIONS } from '../data/cities.ts'
import { convert } from './currency.ts'
import { defaultExpenses } from './ppp-baskets.ts'
import { defaultTaxOptions } from './tax-engine.ts'
import type { CityId, HousingType, OfferInput } from './types.ts'

/** An offer with the city's standard costs and no relocation cost. */
export function createOffer(city: CityId, baseSalary: number, housing: HousingType = 'city-centre'): OfferInput {
  const { salaryGrowth, inflation } = GROWTH_ASSUMPTIONS[getCity(city).jurisdiction]
  const localTax = city === 'san-francisco' ? { usState: 'california' as const } : {}
  return {
    city,
    baseSalary,
    bonus: 0,
    includeBonus: true,
    housing,
    expenses: defaultExpenses(city, housing),
    relocationCost: 0,
    salaryGrowth,
    inflation,
    tax: { ...defaultTaxOptions, ...localTax },
  }
}

const ROUND_TO = 1_000

/** Moves an offer to another city: same pay at today's rate, the new city's costs, tax switches reset. */
export function moveOffer(offer: OfferInput, city: CityId): OfferInput {
  const from = getCity(offer.city)
  const to = getCity(city)
  const toLocal = (amount: number) =>
    from.currency === to.currency ? amount : Math.round(convert(amount, from.currency, to.currency) / ROUND_TO) * ROUND_TO
  return {
    ...createOffer(city, toLocal(offer.baseSalary), offer.housing),
    bonus: toLocal(offer.bonus),
    includeBonus: offer.includeBonus,
    relocationCost: offer.relocationCost > 0 ? GROWTH_ASSUMPTIONS[to.jurisdiction].relocationCost : 0,
  }
}
