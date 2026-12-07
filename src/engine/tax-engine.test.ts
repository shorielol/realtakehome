import { describe, expect, test } from 'vitest'
import { computeTax, defaultTaxOptions } from './tax-engine.ts'
import type { Jurisdiction, TaxBreakdown, TaxOptions } from './types.ts'

function tax(
  jurisdiction: Jurisdiction,
  baseSalary: number,
  options: Partial<TaxOptions> = {},
  extra: { bonus?: number; year?: number; inflation?: number } = {},
): TaxBreakdown {
  return computeTax(jurisdiction, {
    baseSalary,
    bonus: extra.bonus ?? 0,
    options: { ...defaultTaxOptions, ...options },
    year: extra.year ?? 1,
    inflation: extra.inflation ?? 0,
  })
}

const lineAmount = (result: TaxBreakdown, label: RegExp): number =>
  result.lines.find((line) => label.test(line.label))?.amount ?? 0

describe('India, new regime FY 2026-27', () => {
  const STANDARD_DEDUCTION = 75_000
  const onTaxable = (taxable: number) => tax('india', taxable + STANDARD_DEDUCTION).incomeTax

  test.each([
    ['exactly 12.75 lakh gross pays nothing', 1_200_000, 0],
    ['one rupee over pays one rupee plus cess', 1_200_001, 1.04],
    ['marginal relief caps tax at the excess over 12 lakh', 1_250_000, 50_000 * 1.04],
    ['relief has run out by 13 lakh', 1_300_000, 75_000 * 1.04],
    ['15% slab', 1_725_000, 145_000 * 1.04],
    ['top of the 25% slab', 2_400_000, 300_000 * 1.04],
    ['no surcharge at exactly 50 lakh', 5_000_000, 1_080_000 * 1.04],
    ['surcharge relief just over 50 lakh', 5_010_000, 1_090_000 * 1.04],
    ['surcharge relief just over 1 crore', 10_100_000, 2_938_000 * 1.04],
    ['full 10% surcharge at 60 lakh', 6_000_000, 1_380_000 * 1.1 * 1.04],
    ['surcharge stays at 25% above 5 crore', 60_000_000, (300_000 + 57_600_000 * 0.3) * 1.25 * 1.04],
  ])('%s', (_name, taxable, expected) => {
    expect(onTaxable(taxable)).toBeCloseTo(expected, 2)
  })

  test('income below the standard deduction is not taxed', () => {
    expect(tax('india', 50_000)).toMatchObject({ taxableIncome: 0, incomeTax: 0, netTakeHome: 50_000 })
  })

  test('EPF is 12% of basic, lowers take-home and leaves tax alone', () => {
    const without = tax('india', 1_800_000)
    const withEpf = tax('india', 1_800_000, { indiaEpf: true })
    expect(withEpf.retirement).toBeCloseTo(108_000, 6)
    expect(withEpf.totalTax).toBeCloseTo(without.totalTax, 6)
    expect(without.netTakeHome - withEpf.netTakeHome).toBeCloseTo(108_000, 6)
  })
})

describe('India, old regime', () => {
  const old = (gross: number, deductions: number) =>
    tax('india', gross, { indiaRegime: 'old', indiaOldRegimeDeductions: deductions }).incomeTax

  test('deductions come off before the slabs', () => {
    expect(old(1_000_000, 150_000)).toBeCloseTo(72_500 * 1.04, 2)
  })
  test('rebate clears tax at 5 lakh and has no marginal relief above it', () => {
    expect(old(550_000, 0)).toBe(0)
    expect(old(550_100, 0)).toBeCloseTo(12_520 * 1.04, 2)
  })
  test('keeps the 37% surcharge above 5 crore', () => {
    expect(old(70_050_000, 0)).toBeCloseTo((112_500 + 69_000_000 * 0.3) * 1.37 * 1.04, 0)
  })
})

describe('Netherlands 2026', () => {
  const allowance = (gross: number, options: Partial<TaxOptions> = {}, year = 1) =>
    tax('netherlands', gross, { dutchExpatRuling: true, ...options }, { year }).taxFreeAllowance

  test('58,000 without the ruling, with both credits', () => {
    const result = tax('netherlands', 58_000)
    expect(result.incomeTax).toBeCloseTo(14_897.11, 1)
    expect(result.netTakeHome).toBeCloseTo(43_102.89, 1)
  })
  test('credits cannot push tax below zero', () => {
    expect(tax('netherlands', 9_000).incomeTax).toBe(0)
  })
  test('both credits are gone for high earners', () => {
    expect(tax('netherlands', 200_000).incomeTax).toBeCloseTo(
      38_883 * 0.3575 + 39_543 * 0.3756 + 121_574 * 0.495,
      2,
    )
  })

  test.each([
    ['nothing at the 48,013 floor', 48_013, 0],
    ['one euro over the floor frees one euro', 48_014, 1],
    ['partial allowance at 58,000', 58_000, 9_987],
    ['full 30% once the floor stops binding', 68_590, 20_577],
    ['full 30% at 100,000', 100_000, 30_000],
    ['capped at the 262,000 ceiling', 400_000, 78_600],
  ])('expat ruling: %s', (_name, gross, expected) => {
    expect(allowance(gross)).toBeCloseTo(expected, 6)
  })

  test.each([
    [36_497, 0],
    [36_498, 1],
    [58_000, 17_400],
  ])('under-30 master floor at %d', (gross, expected) => {
    expect(allowance(gross, { dutchMastersUnder30: true, dutchAge: 25 })).toBeCloseTo(expected, 6)
  })

  test('the reduced floor ends when the employee turns 30', () => {
    const young = { dutchMastersUnder30: true, dutchAge: 29 }
    expect(allowance(58_000, young, 1)).toBeCloseTo(17_400, 6)
    expect(allowance(58_000, young, 2)).toBeLessThan(6_000)
  })
  test('drops to 27% in year 2, with the 2027 cap', () => {
    expect(allowance(100_000, {}, 2)).toBeCloseTo(27_000, 6)
    expect(allowance(400_000, {}, 2)).toBeCloseTo(273_000 * 0.27, 6)
  })
  test('starting in 2027 means 27% from the first year', () => {
    expect(allowance(100_000, { dutchStartYear: 2027 }, 1)).toBeCloseTo(27_000, 6)
  })
  test('ends after five years', () => {
    expect(allowance(100_000, {}, 5)).toBeCloseTo(27_000, 6)
    expect(allowance(100_000, {}, 6)).toBe(0)
  })
  test('year 2 uses the published 2027 brackets', () => {
    expect(tax('netherlands', 200_000, {}, { year: 2 }).incomeTax).toBeCloseTo(
      39_337 * 0.3584 + 41_482 * 0.3802 + 119_181 * 0.495,
      2,
    )
  })
})

describe('United Kingdom 2026-27', () => {
  test.each([
    [12_570, 0, 0],
    [50_270, 7_540, 3_016],
    [55_000, 9_432, 3_110.6],
    [100_000, 27_432, 4_010.6],
    [110_000, 33_432, 4_210.6],
    [125_140, 42_516, 4_513.4],
    [150_000, 53_703, 5_010.6],
  ])('salary %d', (gross, incomeTax, nationalInsurance) => {
    const result = tax('united-kingdom', gross)
    expect(result.incomeTax).toBeCloseTo(incomeTax, 2)
    expect(result.socialSecurity).toBeCloseTo(nationalInsurance, 2)
  })
  test('the allowance taper makes a 62% marginal rate above 100,000', () => {
    const extra = tax('united-kingdom', 101_000).totalTax - tax('united-kingdom', 100_000).totalTax
    expect(extra).toBeCloseTo(620, 2)
  })
})

describe('Singapore resident rates', () => {
  const EARNED_INCOME_RELIEF = 1_000
  // Cumulative tax as printed in the IRAS table.
  test.each([
    [20_000, 0],
    [30_000, 200],
    [40_000, 550],
    [80_000, 3_350],
    [120_000, 7_950],
    [200_000, 21_150],
    [320_000, 44_550],
    [500_000, 84_150],
    [1_000_000, 199_150],
    [1_100_000, 223_150],
  ])('chargeable income %d', (chargeable, expected) => {
    expect(tax('singapore', chargeable + EARNED_INCOME_RELIEF).incomeTax).toBeCloseTo(expected, 2)
  })
  test('Employment Pass holders pay no CPF', () => {
    expect(tax('singapore', 84_000)).toMatchObject({ retirement: 0, socialSecurity: 0 })
  })
  test('citizens and PRs pay 20% CPF, which is deductible', () => {
    const result = tax('singapore', 84_000, { singaporeStatus: 'citizen-or-pr' })
    expect(result.retirement).toBeCloseTo(16_800, 6)
    expect(result.incomeTax).toBeCloseTo(2_384, 2)
  })
  test('CPF stops at 8,000 a month, and at 102,000 a year with a bonus', () => {
    const pr = { singaporeStatus: 'citizen-or-pr' } as const
    expect(tax('singapore', 120_000, pr).retirement).toBeCloseTo(19_200, 6)
    expect(tax('singapore', 120_000, pr, { bonus: 30_000 }).retirement).toBeCloseTo(20_400, 6)
  })
})

describe('United States 2026, single filer', () => {
  const texas = { usState: 'no-income-tax' } as const
  const california = { usState: 'california' } as const
  const newYork = { usState: 'new-york-city' } as const

  test('federal tax and FICA at 100,000', () => {
    const result = tax('united-states', 100_000, texas)
    expect(result.incomeTax).toBeCloseTo(13_170, 2)
    expect(result.socialSecurity).toBeCloseTo(7_650, 2)
  })
  test('top federal bracket', () => {
    expect(tax('united-states', 640_600 + 16_100, texas).incomeTax).toBeCloseTo(192_979.25, 2)
    expect(tax('united-states', 740_600 + 16_100, texas).incomeTax).toBeCloseTo(192_979.25 + 37_000, 2)
  })
  test('Social Security stops at the wage cap and Additional Medicare starts at 200,000', () => {
    const result = tax('united-states', 250_000, texas)
    expect(lineAmount(result, /Social Security/)).toBeCloseTo(11_439, 2)
    expect(lineAmount(result, /Medicare/)).toBeCloseTo(3_625 + 450, 2)
  })
  test('California matches the FTB schedule', () => {
    expect(lineAmount(tax('united-states', 100_000, california), /California income/)).toBeCloseTo(4_910.86, 1)
    expect(lineAmount(tax('united-states', 768_213 + 5_900, california), /California income/)).toBeCloseTo(
      74_675.27 - 158,
      0,
    )
    expect(lineAmount(tax('united-states', 100_000, california), /SDI/)).toBeCloseTo(1_300, 2)
  })
  test('New York State and City at 100,000', () => {
    const result = tax('united-states', 100_000, newYork)
    expect(lineAmount(result, /New York State/)).toBeCloseTo(4_859.75, 1)
    expect(lineAmount(result, /New York City/)).toBeCloseTo(3_175.17, 1)
    expect(lineAmount(result, /Family Leave/)).toBeCloseTo(411.91, 2)
  })
  test('New York claws back the lower brackets', () => {
    const stateTax = (gross: number) => lineAmount(tax('united-states', gross, newYork), /New York State/)
    expect(stateTax(200_000)).toBeCloseTo(192_000 * 0.059, 2)
    expect(stateTax(1_000_000)).toBeCloseTo(12_141 + (992_000 - 215_400) * 0.0685 + 567 + 2_047, -1)
    expect(stateTax(30_000_000)).toBeCloseTo(29_992_000 * 0.109, 2)
  })
  test('federal brackets are indexed in later years, as the law requires', () => {
    const first = tax('united-states', 100_000, texas).incomeTax
    const later = tax('united-states', 110_000, texas, { year: 2, inflation: 10 }).incomeTax
    expect(later).toBeCloseTo(first * 1.1, 2)
  })
})

describe('every jurisdiction', () => {
  const all: Jurisdiction[] = ['india', 'netherlands', 'united-kingdom', 'singapore', 'united-states']

  test.each(all)('%s: gross splits exactly into tax, retirement and take-home', (jurisdiction) => {
    for (const gross of [0, 1, 25_000, 90_000, 300_000, 5_000_000, 80_000_000]) {
      const result = tax(jurisdiction, gross, { singaporeStatus: 'citizen-or-pr', indiaEpf: true, dutchExpatRuling: true })
      const lineTotal = result.lines.reduce((sum, line) => sum + line.amount, 0)
      expect(result.totalTax + result.retirement + result.netTakeHome).toBeCloseTo(gross, 4)
      expect(lineTotal).toBeCloseTo(result.totalTax + result.retirement, 4)
      expect(result.netTakeHome).toBeGreaterThanOrEqual(0)
    }
  })
  test.each(all)('%s: a bonus is taxed as pay', (jurisdiction) => {
    const withBonus = tax(jurisdiction, 90_000, {}, { bonus: 10_000 })
    expect(withBonus.gross).toBe(100_000)
    expect(withBonus.incomeTax).toBeCloseTo(tax(jurisdiction, 100_000).incomeTax, 6)
  })
})
