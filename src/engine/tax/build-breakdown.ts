import type { TaxBreakdown, TaxLine, TaxLineKind } from '../types.ts'

interface BreakdownParts {
  gross: number
  taxableIncome: number
  taxFreeAllowance?: number
  lines: readonly TaxLine[]
  notes?: readonly string[]
}

const totalOf = (lines: readonly TaxLine[], kind: TaxLineKind): number =>
  lines.filter((line) => line.kind === kind).reduce((sum, line) => sum + line.amount, 0)

export function buildBreakdown({ gross, taxableIncome, taxFreeAllowance = 0, lines, notes = [] }: BreakdownParts): TaxBreakdown {
  const incomeTax = totalOf(lines, 'income-tax')
  const socialSecurity = totalOf(lines, 'social-security')
  const retirement = totalOf(lines, 'retirement')
  const totalTax = incomeTax + socialSecurity
  return {
    gross,
    taxableIncome,
    taxFreeAllowance,
    lines: lines.filter((line) => line.amount > 0),
    incomeTax,
    socialSecurity,
    retirement,
    totalTax,
    netTakeHome: gross - totalTax - retirement,
    effectiveRate: gross > 0 ? totalTax / gross : 0,
    notes,
  }
}
