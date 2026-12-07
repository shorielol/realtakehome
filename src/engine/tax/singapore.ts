import { SINGAPORE } from '../../data/tax-tables.ts'
import type { TaxBreakdown, TaxInput } from '../types.ts'
import { taxFromBrackets } from './brackets.ts'
import { buildBreakdown } from './build-breakdown.ts'

const MONTHS = 12

function employeeCpf(baseSalary: number, bonus: number): number {
  const ordinaryWages = Math.min(baseSalary / MONTHS, SINGAPORE.cpfMonthlyWageCeiling) * MONTHS
  const additionalWages = Math.min(bonus, SINGAPORE.cpfAnnualWageCeiling - ordinaryWages)
  return (ordinaryWages + additionalWages) * SINGAPORE.cpfEmployeeRate
}

/** Singapore does not index its brackets, so later years use the same table. */
export function computeSingaporeTax({ baseSalary, bonus, options }: TaxInput): TaxBreakdown {
  const gross = baseSalary + bonus
  const cpf = options.singaporeStatus === 'citizen-or-pr' ? employeeCpf(baseSalary, bonus) : 0
  const chargeable = Math.max(0, gross - cpf - SINGAPORE.earnedIncomeRelief)

  return buildBreakdown({
    gross,
    taxableIncome: chargeable,
    lines: [
      { label: 'Income tax', amount: taxFromBrackets(chargeable, SINGAPORE.brackets), kind: 'income-tax' },
      { label: 'Your CPF, 20%', amount: cpf, kind: 'retirement' },
    ],
  })
}
