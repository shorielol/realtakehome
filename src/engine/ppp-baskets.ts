import { getCity } from '../data/cities.ts'
import { PPP_FACTORS } from '../data/market-data.ts'
import type { CityId, HousingType, MonthlyExpenses } from './types.ts'

export function defaultExpenses(cityId: CityId, housing: HousingType): MonthlyExpenses {
  const { rent, food, transitUtilities, healthLifestyle } = getCity(cityId)
  return { housing: rent[housing], food, transitUtilities, healthLifestyle }
}

export function totalExpenses({ housing, food, transitUtilities, healthLifestyle }: MonthlyExpenses): number {
  return housing + food + transitUtilities + healthLifestyle
}

/** One adult with a one-bedroom flat in the centre. The same basket prices every city. */
export function standardBasketCost(cityId: CityId): number {
  return totalExpenses(defaultExpenses(cityId, 'city-centre'))
}

/**
 * Units of the home city's money that buy what one unit buys in `from`.
 *
 * National PPP misses how far a city's rent sits from the national average, and the basket is
 * only an estimate. The geometric mean weighs them equally and stays reversible and transitive.
 */
export function cityPppRate(from: CityId, home: CityId): number {
  const national = PPP_FACTORS.perUsd[getCity(home).currency] / PPP_FACTORS.perUsd[getCity(from).currency]
  const basket = standardBasketCost(home) / standardBasketCost(from)
  return Math.sqrt(national * basket)
}
