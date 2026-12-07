import { describe, expect, test } from 'vitest'
import { CITIES } from '../data/cities.ts'
import { PRESETS } from '../data/presets.ts'
import { createOffer } from '../engine/create-offer.ts'
import { defaultComparison, parseComparison, serializeComparison, type ComparisonState } from './url-state.ts'

const roundTrip = (state: ComparisonState) => parseComparison(serializeComparison(state))

describe('shareable link state', () => {
  test('uses the documented parameter names', () => {
    const query = serializeComparison(defaultComparison)
    expect(query).toMatch(/^offers=bengaluru_p1800000~amsterdam_p58000/)
    expect(query).toContain('horizon=5')
    expect(query).toContain('return=8')
    expect(query).not.toContain('%')
  })
  test('every preset survives a round trip', () => {
    for (const { offers } of PRESETS) {
      const state = { ...defaultComparison, offers }
      expect(roundTrip(state)).toEqual({ state, isDamaged: false })
    }
  })
  test('every edited field survives a round trip', () => {
    const offers = CITIES.slice(0, 3).map(({ id }) => ({
      ...createOffer(id, 123_456, 'shared'),
      bonus: 7_000,
      includeBonus: false,
      expenses: { housing: 1, food: 2, transitUtilities: 3, healthLifestyle: 4 },
      relocationCost: 99,
      salaryGrowth: -2.5,
      inflation: 6.5,
      tax: {
        indiaRegime: 'old',
        indiaOldRegimeDeductions: 12_345,
        indiaEpf: true,
        dutchExpatRuling: true,
        dutchMastersUnder30: true,
        dutchAge: 27,
        dutchStartYear: 2027,
        singaporeStatus: 'citizen-or-pr',
        usState: 'california',
      } as const,
    }))
    const state: ComparisonState = {
      offers,
      settings: { anchor: 'GBP', horizonYears: 9, portfolioReturn: 4.5, returnBasis: 'real', fxShock: -15 },
    }
    expect(roundTrip(state)).toEqual({ state, isDamaged: false })
  })
  test('an empty query gives the default comparison', () => {
    expect(parseComparison('')).toEqual({ state: defaultComparison, isDamaged: false })
  })
  test.each([
    'offers=atlantis_p5~pune_p6',
    'offers=pune_pNaN~mumbai_p1000000',
    'offers=pune_p1e999~mumbai_p1000000',
    'offers=pune_p1000000~mumbai_p1000000&horizon=abc',
    'offers=pune_p1000000~mumbai_p1000000&anchor=XYZ',
    'offers=%3Cscript%3E',
    'offers=~~~___',
  ])('repairs a damaged link: %s', (query) => {
    const { state, isDamaged } = parseComparison(query)
    expect(isDamaged).toBe(true)
    expect(state.offers.length).toBeGreaterThanOrEqual(2)
    expect(state.offers.every((offer) => Number.isFinite(offer.baseSalary))).toBe(true)
  })
  test('clamps out-of-range numbers and keeps at most three offers', () => {
    const { state } = parseComparison('offers=pune_p-5~pune_p1~pune_p2~pune_p3&horizon=400&return=900&fx=-99')
    expect(state.offers).toHaveLength(3)
    expect(state.offers[0]?.baseSalary).toBe(0)
    expect(state.settings).toMatchObject({ horizonYears: 10, portfolioReturn: 20, fxShock: -20 })
  })
})
