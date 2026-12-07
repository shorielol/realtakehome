import type { CityBasket, CityId, Jurisdiction } from '../engine/types.ts'

/**
 * Monthly baskets for one adult, in local currency. These are rounded planning estimates set
 * against 2026 rent listings and cost-of-living surveys. They are starting points to edit, not statistics.
 */
export const CITIES: readonly CityBasket[] = [
  { id: 'bengaluru', name: 'Bengaluru', jurisdiction: 'india', currency: 'INR', rent: { 'city-centre': 26_000, shared: 14_000 }, food: 12_000, transitUtilities: 6_000, healthLifestyle: 11_000 },
  { id: 'mumbai', name: 'Mumbai', jurisdiction: 'india', currency: 'INR', rent: { 'city-centre': 48_000, shared: 22_000 }, food: 13_000, transitUtilities: 6_000, healthLifestyle: 12_000 },
  { id: 'pune', name: 'Pune', jurisdiction: 'india', currency: 'INR', rent: { 'city-centre': 20_000, shared: 11_000 }, food: 11_000, transitUtilities: 5_000, healthLifestyle: 10_000 },
  { id: 'delhi-ncr', name: 'Delhi NCR', jurisdiction: 'india', currency: 'INR', rent: { 'city-centre': 25_000, shared: 13_000 }, food: 12_000, transitUtilities: 6_000, healthLifestyle: 11_000 },
  { id: 'amsterdam', name: 'Amsterdam', jurisdiction: 'netherlands', currency: 'EUR', rent: { 'city-centre': 2_200, shared: 1_100 }, food: 450, transitUtilities: 250, healthLifestyle: 450 },
  { id: 'rotterdam', name: 'Rotterdam', jurisdiction: 'netherlands', currency: 'EUR', rent: { 'city-centre': 1_550, shared: 850 }, food: 420, transitUtilities: 240, healthLifestyle: 420 },
  { id: 'london', name: 'London', jurisdiction: 'united-kingdom', currency: 'GBP', rent: { 'city-centre': 2_200, shared: 1_050 }, food: 420, transitUtilities: 380, healthLifestyle: 350 },
  { id: 'singapore', name: 'Singapore', jurisdiction: 'singapore', currency: 'SGD', rent: { 'city-centre': 3_600, shared: 1_500 }, food: 850, transitUtilities: 280, healthLifestyle: 650 },
  { id: 'new-york', name: 'New York City', jurisdiction: 'united-states', currency: 'USD', rent: { 'city-centre': 4_200, shared: 2_000 }, food: 950, transitUtilities: 330, healthLifestyle: 850 },
  { id: 'san-francisco', name: 'San Francisco', jurisdiction: 'united-states', currency: 'USD', rent: { 'city-centre': 3_400, shared: 1_800 }, food: 900, transitUtilities: 330, healthLifestyle: 850 },
]

const cityById = new Map<CityId, CityBasket>(CITIES.map((city) => [city.id, city]))

export const isCityId = (value: string): value is CityId => cityById.has(value as CityId)

export function getCity(id: CityId): CityBasket {
  const city = cityById.get(id)
  if (!city) throw new Error(`Unknown city: ${id}`)
  return city
}

export interface GrowthAssumptions {
  /** Percentages. */
  salaryGrowth: number
  inflation: number
  /** Deposit, flights and visa for someone moving in, in local currency. */
  relocationCost: number
}

/** Editable starting assumptions, not forecasts. */
export const GROWTH_ASSUMPTIONS: Readonly<Record<Jurisdiction, GrowthAssumptions>> = {
  india: { salaryGrowth: 9, inflation: 4.5, relocationCost: 60_000 },
  netherlands: { salaryGrowth: 3.5, inflation: 2.5, relocationCost: 4_500 },
  'united-kingdom': { salaryGrowth: 3.5, inflation: 2.5, relocationCost: 6_000 },
  singapore: { salaryGrowth: 4, inflation: 2, relocationCost: 5_000 },
  'united-states': { salaryGrowth: 3.5, inflation: 2.5, relocationCost: 7_000 },
}
