import { describe, expect, test } from 'vitest'
import { createOffer } from './create-offer.ts'
import type { OfferInput, ProjectionSettings } from './types.ts'
import { findCrossover, projectWealth } from './wealth-projector.ts'

const settings: ProjectionSettings = {
  anchor: 'INR',
  horizonYears: 5,
  portfolioReturn: 8,
  returnBasis: 'nominal',
  fxShock: 0,
}

/** Tax-free pay and flat costs, so the surplus is exactly 10,000 a month. */
const flat: OfferInput = {
  ...createOffer('pune', 360_000),
  expenses: { housing: 20_000, food: 0, transitUtilities: 0, healthLifestyle: 0 },
  salaryGrowth: 0,
  inflation: 0,
  relocationCost: 0,
}

describe('projectWealth', () => {
  test('matches the closed-form annuity', () => {
    const monthly = 1.08 ** (1 / 12) - 1
    const expected = (10_000 * (1.08 ** 5 - 1)) / monthly
    expect(projectWealth(flat, settings).years.at(-1)?.wealthLocal).toBeCloseTo(expected, 4)
  })
  test('with no return, wealth is the sum of surpluses', () => {
    const { years } = projectWealth(flat, { ...settings, portfolioReturn: 0 })
    expect(years.map((year) => Math.round(year.wealthLocal))).toEqual([0, 120_000, 240_000, 360_000, 480_000, 600_000])
  })
  test('starts below zero by the relocation cost', () => {
    const { years, monthlyWealthAnchor } = projectWealth({ ...flat, relocationCost: 50_000 }, settings)
    expect(years[0]?.wealthLocal).toBe(-50_000)
    expect(monthlyWealthAnchor[0]).toBe(-50_000)
  })
  test('covers one to ten years, with a point for every month', () => {
    for (const horizonYears of [1, 10]) {
      const projection = projectWealth(flat, { ...settings, horizonYears })
      expect(projection.years).toHaveLength(horizonYears + 1)
      expect(projection.monthlyWealthAnchor).toHaveLength(horizonYears * 12 + 1)
    }
  })
  test('salary grows, costs inflate and tax is recomputed each year', () => {
    const offer = { ...createOffer('bengaluru', 1_250_000), salaryGrowth: 10, inflation: 5 }
    const { years } = projectWealth(offer, settings)
    expect(years[1]?.tax).toBe(0)
    expect(years[2]?.gross).toBeCloseTo(1_375_000, 4)
    expect(years[2]?.tax).toBeCloseTo(78_000, 4)
    expect(years[2]?.livingCosts).toBeCloseTo(55_000 * 12 * 1.05, 4)
  })
  test('the Dutch ruling steps down in year 2 and ends after year 5', () => {
    const base = createOffer('amsterdam', 100_000)
    const offer = { ...base, salaryGrowth: 0, inflation: 0, tax: { ...base.tax, dutchExpatRuling: true } }
    const { years } = projectWealth(offer, { ...settings, horizonYears: 6 })
    expect(years[2]!.net).toBeLessThan(years[1]!.net)
    expect(years[6]!.net).toBeLessThan(years[5]!.net - 5_000)
  })
  test('a real return adds local inflation', () => {
    const inflating = { ...flat, inflation: 4 }
    const real = projectWealth(inflating, { ...settings, returnBasis: 'real' })
    const nominal = projectWealth(inflating, { ...settings, portfolioReturn: (1.08 * 1.04 - 1) * 100 })
    expect(real.years[5]?.wealthLocal).toBeCloseTo(nominal.years[5]!.wealthLocal, 4)
  })
  test('the currency shock lands in full at the horizon and skips anchor-currency offers', () => {
    const abroad = createOffer('amsterdam', 90_000)
    const last = (offer: OfferInput, fxShock: number) => projectWealth(offer, { ...settings, fxShock }).years.at(-1)!.wealthAnchor
    expect(last(abroad, -20) / last(abroad, 0)).toBeCloseTo(0.8, 9)
    expect(last(abroad, 20) / last(abroad, 0)).toBeCloseTo(1.2, 9)
    expect(last(flat, 20)).toBe(last(flat, 0))
  })
  test('tracks locked EPF apart from investable wealth', () => {
    const base = createOffer('bengaluru', 1_800_000)
    const offer = { ...base, salaryGrowth: 0, tax: { ...base.tax, indiaEpf: true } }
    expect(projectWealth(offer, settings).years[5]?.lockedRetirement).toBeCloseTo(540_000, 4)
  })
})

describe('findCrossover', () => {
  test('interpolates between months and names the new leader', () => {
    const steady = Array.from({ length: 25 }, (_, month) => month * 10)
    const late = Array.from({ length: 25 }, (_, month) => month * 20 - 185)
    expect(findCrossover(steady, late)).toEqual({ year: 18.5 / 12, overtaker: 'second' })
    expect(findCrossover(late, steady)).toEqual({ year: 18.5 / 12, overtaker: 'first' })
  })
  test('returns null when the lead never changes, including from a shared start', () => {
    expect(findCrossover([0, 2, 4], [0, 1, 2])).toBeNull()
    expect(findCrossover([0, 0, 0], [0, 0, 0])).toBeNull()
  })
  test('reports the last change when the lead swaps twice', () => {
    expect(findCrossover([0, 2, 0, 4], [1, 1, 1, 1])?.overtaker).toBe('first')
    expect(findCrossover([0, 2, 0, 4], [1, 1, 1, 1])?.year).toBeCloseTo(2.25 / 12, 9)
  })
})
