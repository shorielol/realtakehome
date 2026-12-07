import { UNITED_STATES } from '../../data/tax-tables.ts'
import type { TaxBreakdown, TaxInput, TaxLine, UsState } from '../types.ts'
import { indexFactor, scaleBrackets, taxFromBrackets } from './brackets.ts'
import { buildBreakdown } from './build-breakdown.ts'

/** New York withdraws the benefit of its lower brackets as income rises. */
function newYorkStateTax(gross: number, taxable: number): number {
  const { brackets, recapture } = UNITED_STATES.newYork
  const { flatFrom, flatRate, phaseInWidth, steps, topFlatFrom, topFlatRate } = recapture
  const scheduleTax = taxFromBrackets(taxable, brackets)
  const phaseIn = (from: number) => Math.min(Math.max(0, gross - from), phaseInWidth) / phaseInWidth

  if (gross > topFlatFrom) return taxable * topFlatRate
  const step = steps.findLast(({ above }) => taxable > above)
  if (step) return scheduleTax + step.base + step.increment * phaseIn(step.above)
  return scheduleTax + (taxable * flatRate - scheduleTax) * phaseIn(flatFrom)
}

function newYorkCityTax(gross: number, taxable: number): number {
  const { brackets, schoolCredit } = UNITED_STATES.newYorkCity
  const fixed = gross <= schoolCredit.fixedIncomeLimit ? schoolCredit.fixed : 0
  const reduction =
    gross <= schoolCredit.rateReductionIncomeLimit ? taxFromBrackets(taxable, schoolCredit.rateReduction) : 0
  return Math.max(0, taxFromBrackets(taxable, brackets) - fixed - reduction)
}

function newYorkLines(gross: number): TaxLine[] {
  const { standardDeduction, paidFamilyLeave } = UNITED_STATES.newYork
  const taxable = Math.max(0, gross - standardDeduction)
  return [
    { label: 'New York State income tax', amount: newYorkStateTax(gross, taxable), kind: 'income-tax' },
    { label: 'New York City income tax', amount: newYorkCityTax(gross, taxable), kind: 'income-tax' },
    {
      label: 'New York Paid Family Leave',
      amount: Math.min(gross * paidFamilyLeave.rate, paidFamilyLeave.cap),
      kind: 'social-security',
    },
  ]
}

function californiaLines(gross: number, factor: number): TaxLine[] {
  const { behaviouralHealth, brackets, disabilityInsuranceRate, exemptionCredit, standardDeduction } =
    UNITED_STATES.california
  const taxable = Math.max(0, gross - standardDeduction * factor)
  const scheduleTax = taxFromBrackets(taxable, scaleBrackets(brackets, factor))
  const surtax = Math.max(0, taxable - behaviouralHealth.from) * behaviouralHealth.rate
  return [
    {
      label: 'California income tax',
      amount: Math.max(0, scheduleTax - exemptionCredit * factor) + surtax,
      kind: 'income-tax',
    },
    { label: 'California SDI, 1.3%', amount: gross * disabilityInsuranceRate, kind: 'social-security' },
  ]
}

function stateLines(state: UsState, gross: number, factor: number): TaxLine[] {
  switch (state) {
    case 'new-york-city':
      return newYorkLines(gross)
    case 'california':
      return californiaLines(gross, factor)
    case 'no-income-tax':
      return []
  }
}

/** Federal and Californian thresholds are indexed by law. New York's are not. */
export function computeUnitedStatesTax({ baseSalary, bonus, options, year, inflation }: TaxInput): TaxBreakdown {
  const gross = baseSalary + bonus
  const factor = indexFactor(inflation, year - 1)
  const { federal, medicare, socialSecurity } = UNITED_STATES
  const taxable = Math.max(0, gross - federal.standardDeduction * factor)
  const additionalMedicare = Math.max(0, gross - medicare.additionalFrom) * medicare.additionalRate

  return buildBreakdown({
    gross,
    taxableIncome: taxable,
    lines: [
      {
        label: 'Federal income tax',
        amount: taxFromBrackets(taxable, scaleBrackets(federal.brackets, factor)),
        kind: 'income-tax',
      },
      ...stateLines(options.usState, gross, factor),
      {
        label: 'Social Security, 6.2%',
        amount: Math.min(gross, socialSecurity.wageCap * factor) * socialSecurity.rate,
        kind: 'social-security',
      },
      { label: 'Medicare', amount: gross * medicare.rate + additionalMedicare, kind: 'social-security' },
    ],
  })
}
