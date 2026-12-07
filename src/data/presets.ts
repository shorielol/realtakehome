import { createOffer } from '../engine/create-offer.ts'
import type { CityId, OfferInput, TaxOptions } from '../engine/types.ts'
import { getCity, GROWTH_ASSUMPTIONS } from './cities.ts'

export interface Preset {
  id: string
  title: string
  detail: string
  offers: readonly OfferInput[]
}

/** An offer that means moving, so it carries the destination's relocation cost. */
function movingOffer(city: CityId, baseSalary: number, tax: Partial<TaxOptions> = {}): OfferInput {
  const offer = createOffer(city, baseSalary)
  const { relocationCost } = GROWTH_ASSUMPTIONS[getCity(city).jurisdiction]
  return { ...offer, relocationCost, tax: { ...offer.tax, ...tax } }
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'bengaluru-amsterdam',
    title: 'Bengaluru vs Amsterdam',
    detail: '₹18 LPA vs €58,000 + 30% ruling',
    offers: [createOffer('bengaluru', 1_800_000), movingOffer('amsterdam', 58_000, { dutchExpatRuling: true })],
  },
  {
    id: 'pune-mumbai',
    title: 'Pune vs Mumbai',
    detail: '₹12 LPA vs ₹16.5 LPA',
    offers: [createOffer('pune', 1_200_000), movingOffer('mumbai', 1_650_000)],
  },
  {
    id: 'delhi-london',
    title: 'Delhi NCR vs London',
    detail: '₹22 LPA vs £55,000',
    offers: [createOffer('delhi-ncr', 2_200_000), movingOffer('london', 55_000)],
  },
  {
    id: 'bengaluru-singapore',
    title: 'Bengaluru vs Singapore',
    detail: '₹28 LPA vs S$84,000 on an EP',
    offers: [createOffer('bengaluru', 2_800_000), movingOffer('singapore', 84_000)],
  },
]
