import { INDIA } from '../../data/tax-tables.ts'
import type { TaxBreakdown, TaxInput } from '../types.ts'
import { taxFromBrackets } from './brackets.ts'
import { buildBreakdown } from './build-breakdown.ts'

type Regime = (typeof INDIA)['newRegime'] | (typeof INDIA)['oldRegime']

/** Slab tax after the section 156 rebate (section 87A of the 1961 Act). */
function taxAfterRebate(taxable: number, regime: Regime): number {
  const slabTax = taxFromBrackets(taxable, regime.brackets)
  if (taxable <= regime.rebateIncomeLimit) return 0
  if (!regime.rebateMarginalRelief) return slabTax
  return Math.min(slabTax, taxable - regime.rebateIncomeLimit)
}

/** Adds the surcharge, capped so that crossing a threshold never costs more than the income that crossed it. */
function taxWithSurcharge(taxable: number, regime: Regime): number {
  const baseTax = taxAfterRebate(taxable, regime)
  const tierIndex = regime.surcharge.findLastIndex((tier) => taxable > tier.above)
  const tier = regime.surcharge[tierIndex]
  if (!tier) return baseTax
  const rateBelow = regime.surcharge[tierIndex - 1]?.rate ?? 0
  const taxAtThreshold = taxAfterRebate(tier.above, regime) * (1 + rateBelow)
  return Math.min(baseTax * (1 + tier.rate), taxAtThreshold + (taxable - tier.above))
}

/** Indian slabs are not indexed by law, so later years use the same table. */
export function computeIndiaTax({ baseSalary, bonus, options }: TaxInput): TaxBreakdown {
  const gross = baseSalary + bonus
  const isOld = options.indiaRegime === 'old'
  const regime = isOld ? INDIA.oldRegime : INDIA.newRegime
  const deductions = regime.standardDeduction + (isOld ? options.indiaOldRegimeDeductions : 0)
  const taxable = Math.max(0, gross - deductions)
  const tax = taxWithSurcharge(taxable, regime)
  const epf = options.indiaEpf ? baseSalary * INDIA.epfBasicShare * INDIA.epfRate : 0
  const isRebated = tax === 0 && taxFromBrackets(taxable, regime.brackets) > 0

  return buildBreakdown({
    gross,
    taxableIncome: taxable,
    lines: [
      { label: 'Income tax', amount: tax, kind: 'income-tax' },
      { label: 'Health and education cess, 4%', amount: tax * INDIA.cessRate, kind: 'income-tax' },
      { label: 'Your EPF, 12% of basic', amount: epf, kind: 'retirement' },
    ],
    notes: isRebated ? ['The section 156 rebate (formerly 87A) clears the whole tax bill.'] : [],
  })
}
