import { describe, expect, test } from 'vitest'
import { PRESETS } from '../data/presets.ts'
import { createOffer } from './create-offer.ts'
import { evaluateOffers, grossToMatch } from './offer-evaluator.ts'
import type { OfferInput, ProjectionSettings } from './types.ts'
import { buildVerdict } from './verdict.ts'

const settings: ProjectionSettings = {
  anchor: 'INR',
  horizonYears: 5,
  portfolioReturn: 8,
  returnBasis: 'nominal',
  fxShock: 0,
}
const withRuling = (offer: OfferInput): OfferInput => ({ ...offer, tax: { ...offer.tax, dutchExpatRuling: true } })
const bengaluru = createOffer('bengaluru', 1_800_000)
const amsterdam = withRuling(createOffer('amsterdam', 58_000))

describe('evaluateOffers', () => {
  const [home, abroad] = evaluateOffers([bengaluru, amsterdam], settings)

  test('monthly surplus is take-home less costs', () => {
    expect(home!.monthlyNet).toBeCloseTo((1_800_000 - 150_800) / 12, 4)
    expect(home!.monthlySurplus).toBeCloseTo(home!.monthlyNet - 55_000, 6)
    expect(home!.savingsRate).toBeCloseTo(home!.monthlySurplus / home!.monthlyNet, 9)
  })
  test('the first offer sets the lifestyle index at 100', () => {
    expect(home!.lifestyleIndex).toBeCloseTo(100, 9)
    expect(abroad!.lifestyleIndex).toBeCloseTo((100 * abroad!.homeEquivalentNet) / home!.monthlyNet, 9)
  })
  test('cutting your own rent moves surplus but not the city price level', () => {
    const frugal = { ...amsterdam, expenses: { ...amsterdam.expenses, housing: 800 } }
    const [, result] = evaluateOffers([bengaluru, frugal], settings)
    expect(result!.monthlySurplus).toBeCloseTo(abroad!.monthlySurplus + 1_400, 6)
    expect(result!.lifestyleIndex).toBeCloseTo(abroad!.lifestyleIndex, 9)
  })
  test('a switched-off bonus is ignored', () => {
    const [off] = evaluateOffers([{ ...bengaluru, bonus: 500_000, includeBonus: false }], settings)
    const [on] = evaluateOffers([{ ...bengaluru, bonus: 500_000, includeBonus: true }], settings)
    expect(off!.tax.gross).toBe(1_800_000)
    expect(on!.tax.gross).toBe(2_300_000)
  })
})

describe('grossToMatch', () => {
  test('the solved salary reproduces the target surplus', () => {
    const [home] = evaluateOffers([bengaluru], settings)
    const gross = grossToMatch(amsterdam, 'INR', home!.monthlySurplusAnchor)
    const [, matched] = evaluateOffers([bengaluru, { ...amsterdam, baseSalary: gross! }], settings)
    expect(matched!.monthlySurplusAnchor).toBeCloseTo(home!.monthlySurplusAnchor, 0)
  })
  test('finds the lowest salary when tax rules make take-home dip', () => {
    // Just above 12.75 lakh, marginal relief plus cess takes slightly more than each extra rupee.
    const offer = createOffer('bengaluru', 1_800_000)
    const target = 1_270_000 / 12 - 55_000
    expect(grossToMatch(offer, 'INR', target)).toBeCloseTo(1_270_000, 0)
  })
  test('returns null for a target no salary reaches', () => {
    expect(grossToMatch(amsterdam, 'INR', Infinity)).toBeNull()
  })
})

describe('buildVerdict', () => {
  const verdictFor = (offers: OfferInput[], overrides: Partial<ProjectionSettings> = {}) => {
    const merged = { ...settings, ...overrides }
    return buildVerdict(offers, evaluateOffers(offers, merged), merged)
  }

  test('names the cash winner, the lifestyle gap and the matching salary', () => {
    const verdict = verdictFor([bengaluru, amsterdam])
    expect(verdict.headline).toMatch(/^Bengaluru leaves you ₹[\d,]+ more a month than Amsterdam\.$/)
    expect(verdict.winners).toMatchObject({ cash: 0, lifestyle: 0 })
    expect(verdict.matches).toHaveLength(1)
    expect(verdict.matches[0]!.grossForCash).toBeGreaterThan(58_000)
  })
  test('sharing a flat flips the cash winner', () => {
    const share = (offer: OfferInput) => createOffer(offer.city, offer.baseSalary, 'shared')
    expect(verdictFor([share(bengaluru), withRuling(share(amsterdam))]).winners.cash).toBe(1)
  })
  test('tells two offers in one city apart', () => {
    expect(verdictFor([createOffer('pune', 1_200_000), createOffer('pune', 1_500_000)]).headline).toMatch(/^Offer B \(Pune\)/)
  })
  test('calls identical offers level', () => {
    const verdict = verdictFor([bengaluru, bengaluru])
    expect(verdict.winners).toEqual({ cash: null, lifestyle: null, wealth: null })
    expect(verdict.headline).toMatch(/same/)
    expect(verdict.matches).toEqual([])
  })
  test('says so when no offer covers its costs', () => {
    expect(verdictFor([createOffer('mumbai', 600_000), createOffer('london', 26_000)]).headline).toMatch(/covers its living costs/)
  })
  test('housing alone decides the cash winner in every preset, as the readme says', () => {
    for (const { offers } of PRESETS) {
      const shared = offers.map((offer) => ({ ...offer, expenses: createOffer(offer.city, 0, 'shared').expenses }))
      expect(verdictFor([...offers]).winners.cash).toBe(0)
      expect(verdictFor(shared).winners.cash).toBe(1)
    }
  })
  test('every preset yields finite numbers and a verdict', () => {
    for (const preset of PRESETS) {
      const results = evaluateOffers(preset.offers, settings)
      expect(buildVerdict(preset.offers, results, settings).headline.length).toBeGreaterThan(10)
      for (const result of results) {
        expect(Number.isFinite(result.finalWealthAnchor)).toBe(true)
        expect(Number.isFinite(result.lifestyleIndex)).toBe(true)
      }
    }
  })
})
