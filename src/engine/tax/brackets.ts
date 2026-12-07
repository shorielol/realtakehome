import type { Bracket } from '../../data/tax-tables.ts'

/** Marginal tax: each slice of income is taxed only at its own bracket's rate. */
export function taxFromBrackets(income: number, brackets: readonly Bracket[]): number {
  let tax = 0
  let lower = 0
  for (const { upTo, rate } of brackets) {
    if (income <= lower) break
    tax += (Math.min(income, upTo) - lower) * rate
    lower = upTo
  }
  return tax
}

export function scaleBrackets(brackets: readonly Bracket[], factor: number): readonly Bracket[] {
  return brackets.map(({ upTo, rate }) => ({ upTo: upTo * factor, rate }))
}

/** How far prices have moved after `years` at a percentage inflation rate. */
export function indexFactor(inflation: number, years: number): number {
  return (1 + inflation / 100) ** Math.max(0, years)
}
