import { NETHERLANDS, type DutchYearTable } from '../../data/tax-tables.ts'
import type { TaxBreakdown, TaxInput, TaxOptions } from '../types.ts'
import { indexFactor, scaleBrackets, taxFromBrackets } from './brackets.ts'
import { buildBreakdown } from './build-breakdown.ts'

const LAST_PUBLISHED_YEAR = 2027
const REDUCED_FLOOR_AGE_LIMIT = 30

function scaleTable(table: DutchYearTable, factor: number): DutchYearTable {
  return {
    brackets: scaleBrackets(table.brackets, factor),
    generalCredit: {
      max: table.generalCredit.max * factor,
      phaseOutFrom: table.generalCredit.phaseOutFrom * factor,
      phaseOutRate: table.generalCredit.phaseOutRate,
    },
    labourCredit: table.labourCredit.map(({ from, base, rate }) => ({ from: from * factor, base: base * factor, rate })),
    labourCreditEnds: table.labourCreditEnds * factor,
    ruling: {
      rate: table.ruling.rate,
      salaryFloor: table.ruling.salaryFloor * factor,
      salaryFloorMastersUnder30: table.ruling.salaryFloorMastersUnder30 * factor,
      salaryCap: table.ruling.salaryCap * factor,
    },
  }
}

/** 2026 and 2027 are published. Dutch law indexes the amounts after that, so they grow with inflation. */
function tableFor(calendarYear: number, inflation: number): DutchYearTable {
  if (calendarYear <= 2026) return NETHERLANDS.years[2026]
  const latest = NETHERLANDS.years[LAST_PUBLISHED_YEAR]
  if (calendarYear === LAST_PUBLISHED_YEAR) return latest
  return scaleTable(latest, indexFactor(inflation, calendarYear - LAST_PUBLISHED_YEAR))
}

function generalCredit(income: number, { generalCredit: credit }: DutchYearTable): number {
  return Math.max(0, credit.max - credit.phaseOutRate * Math.max(0, income - credit.phaseOutFrom))
}

function labourCredit(income: number, table: DutchYearTable): number {
  if (income >= table.labourCreditEnds) return 0
  const segment = table.labourCredit.findLast(({ from }) => income >= from)
  return segment ? Math.max(0, segment.base + segment.rate * (income - segment.from)) : 0
}

interface Allowance {
  amount: number
  notes: readonly string[]
}

/** The allowance may not push taxable pay below the salary floor, so it is partial just above it. */
function expatAllowance(gross: number, year: number, options: TaxOptions, table: DutchYearTable): Allowance {
  if (!options.dutchExpatRuling) return { amount: 0, notes: [] }
  if (year > NETHERLANDS.rulingMaxYears) {
    return { amount: 0, notes: [`The expat ruling ended after ${NETHERLANDS.rulingMaxYears} years.`] }
  }
  const { rate, salaryCap, salaryFloor, salaryFloorMastersUnder30 } = table.ruling
  const isUnder30 = options.dutchAge + year - 1 < REDUCED_FLOOR_AGE_LIMIT
  const floor = options.dutchMastersUnder30 && isUnder30 ? salaryFloorMastersUnder30 : salaryFloor
  const floorText = `€${Math.round(floor).toLocaleString('en-GB')}`
  if (gross <= floor) return { amount: 0, notes: [`No expat allowance: pay must exceed the ${floorText} floor.`] }

  const full = rate * Math.min(gross, salaryCap)
  const amount = Math.min(full, gross - floor)
  const ratePercent = Math.round(rate * 100)
  if (amount === full) return { amount, notes: [`Full ${ratePercent}% expat allowance applies.`] }
  const reached = ((amount / gross) * 100).toFixed(1)
  return {
    amount,
    notes: [`The ${floorText} salary floor cuts the ${ratePercent}% allowance to ${reached}% of pay.`],
  }
}

export function computeNetherlandsTax({ baseSalary, bonus, options, year, inflation }: TaxInput): TaxBreakdown {
  const gross = baseSalary + bonus
  const table = tableFor(options.dutchStartYear + year - 1, inflation)
  const allowance = expatAllowance(gross, year, options, table)
  const taxable = gross - allowance.amount
  const beforeCredits = taxFromBrackets(taxable, table.brackets)
  const credits = generalCredit(taxable, table) + labourCredit(taxable, table)

  return buildBreakdown({
    gross,
    taxableIncome: taxable,
    taxFreeAllowance: allowance.amount,
    lines: [
      {
        label: 'Box 1 tax and national insurance, after credits',
        amount: Math.max(0, beforeCredits - credits),
        kind: 'income-tax',
      },
    ],
    notes: allowance.notes,
  })
}
