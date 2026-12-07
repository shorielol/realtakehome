import type { CurrencyCode } from '../engine/types.ts'

/** European Central Bank reference rates, units of each currency per US dollar. */
export const EXCHANGE_RATES = {
  date: '7 December 2026',
  source: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/',
  unitsPerUsd: { USD: 1, EUR: 0.92039, GBP: 0.77009, SGD: 1.2932, INR: 92.73 } satisfies Record<CurrencyCode, number>,
} as const

/**
 * World Bank PPP conversion factors for household consumption (PA.NUS.PRVT.PP), 2025:
 * the local currency needed to buy what one dollar buys in the United States.
 */
export const PPP_FACTORS = {
  year: 2025,
  source: 'https://data.worldbank.org/indicator/PA.NUS.PRVT.PP',
  perUsd: { USD: 1, EUR: 0.767344, GBP: 0.701529, SGD: 1.023815, INR: 19.838916 } satisfies Record<CurrencyCode, number>,
} as const
