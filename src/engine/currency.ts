import { EXCHANGE_RATES } from '../data/market-data.ts'
import type { CurrencyCode } from './types.ts'

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return amount
  return (amount / EXCHANGE_RATES.unitsPerUsd[from]) * EXCHANGE_RATES.unitsPerUsd[to]
}
