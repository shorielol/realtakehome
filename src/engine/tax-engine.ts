import { computeIndiaTax } from './tax/india.ts'
import { computeNetherlandsTax } from './tax/netherlands.ts'
import { computeSingaporeTax } from './tax/singapore.ts'
import { computeUnitedKingdomTax } from './tax/united-kingdom.ts'
import { computeUnitedStatesTax } from './tax/united-states.ts'
import type { Jurisdiction, TaxBreakdown, TaxInput, TaxOptions } from './types.ts'

export const defaultTaxOptions: TaxOptions = {
  indiaRegime: 'new',
  indiaOldRegimeDeductions: 150_000,
  indiaEpf: false,
  dutchExpatRuling: false,
  dutchMastersUnder30: false,
  dutchAge: 25,
  dutchStartYear: 2026,
  singaporeStatus: 'employment-pass',
  usState: 'new-york-city',
}

const engines: Readonly<Record<Jurisdiction, (input: TaxInput) => TaxBreakdown>> = {
  india: computeIndiaTax,
  netherlands: computeNetherlandsTax,
  'united-kingdom': computeUnitedKingdomTax,
  singapore: computeSingaporeTax,
  'united-states': computeUnitedStatesTax,
}

export function computeTax(jurisdiction: Jurisdiction, input: TaxInput): TaxBreakdown {
  return engines[jurisdiction](input)
}
