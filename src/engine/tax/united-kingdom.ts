import { UNITED_KINGDOM } from '../../data/tax-tables.ts'
import type { TaxBreakdown, TaxInput } from '../types.ts'
import { taxFromBrackets } from './brackets.ts'
import { buildBreakdown } from './build-breakdown.ts'

/** UK thresholds are frozen in cash terms, so later years use the same table. */
export function computeUnitedKingdomTax({ baseSalary, bonus }: TaxInput): TaxBreakdown {
  const gross = baseSalary + bonus
  const { personalAllowance, allowanceTaperFrom, brackets, nationalInsurance } = UNITED_KINGDOM
  const taper = Math.max(0, gross - allowanceTaperFrom) / 2
  const allowance = Math.max(0, personalAllowance - taper)
  const taxable = Math.max(0, gross - allowance)

  return buildBreakdown({
    gross,
    taxableIncome: taxable,
    lines: [
      { label: 'Income tax', amount: taxFromBrackets(taxable, brackets), kind: 'income-tax' },
      { label: 'National Insurance, class 1', amount: taxFromBrackets(gross, nationalInsurance), kind: 'social-security' },
    ],
    notes:
      taper > 0
        ? [`Pay above £100,000 has cut the personal allowance to £${Math.round(allowance).toLocaleString('en-GB')}.`]
        : [],
  })
}
