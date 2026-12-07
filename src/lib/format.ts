import type { CurrencyCode } from '../engine/types.ts'

export const CURRENCY_SYMBOLS: Readonly<Record<CurrencyCode, string>> = {
  INR: '₹',
  EUR: '€',
  GBP: '£',
  USD: '$',
  SGD: 'S$',
}

const MINUS = '−'
const indianGrouping = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const westernGrouping = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })

const groupDigits = (value: number, currency: CurrencyCode): string =>
  (currency === 'INR' ? indianGrouping : westernGrouping).format(value)

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const rounded = Math.round(Math.abs(amount))
  const sign = amount < 0 && rounded > 0 ? MINUS : ''
  return `${sign}${CURRENCY_SYMBOLS[currency]}${groupDigits(rounded, currency)}`
}

export function formatSignedMoney(amount: number, currency: CurrencyCode): string {
  return amount > 0 ? `+${formatMoney(amount, currency)}` : formatMoney(amount, currency)
}

interface Unit {
  size: number
  suffix: string
  decimals: number
}

const INDIAN_UNITS: readonly Unit[] = [
  { size: 10_000_000, suffix: 'Cr', decimals: 2 },
  { size: 100_000, suffix: 'L', decimals: 2 },
  { size: 1_000, suffix: 'k', decimals: 1 },
]
const WESTERN_UNITS: readonly Unit[] = [
  { size: 1_000_000, suffix: 'M', decimals: 2 },
  { size: 1_000, suffix: 'k', decimals: 1 },
]

/** Short form for chart labels: ₹16.5L, €58.4k. */
export function formatCompact(amount: number, currency: CurrencyCode): string {
  const size = Math.abs(amount)
  const unit = (currency === 'INR' ? INDIAN_UNITS : WESTERN_UNITS).find((candidate) => size >= candidate.size)
  if (!unit) return formatMoney(amount, currency)
  const sign = amount < 0 ? MINUS : ''
  return `${sign}${CURRENCY_SYMBOLS[currency]}${Number((size / unit.size).toFixed(unit.decimals))}${unit.suffix}`
}

/** Takes a fraction, so 0.123 is 12.3%. */
export function formatPercent(fraction: number, decimals = 1): string {
  const text = (Math.abs(fraction) * 100).toFixed(decimals)
  return `${fraction < 0 && Number(text) > 0 ? MINUS : ''}${text}%`
}

const TYPED_AMOUNT = /^(?:₹|€|£|S?\$)?\s*(\d*\.?\d+)\s*(k|l|lpa|lakh|cr|m)?$/i
const TYPED_UNITS: Readonly<Record<string, number>> = {
  k: 1_000,
  l: 100_000,
  lpa: 100_000,
  lakh: 100_000,
  cr: 10_000_000,
  m: 1_000_000,
}

/** Reads what people type for pay: 18,00,000, 58k, 16.5 LPA. Null means it is not an amount. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replaceAll(',', '').trim()
  if (cleaned === '') return 0
  const match = TYPED_AMOUNT.exec(cleaned)
  if (!match) return null
  return Math.round(Number(match[1]) * (TYPED_UNITS[match[2]?.toLowerCase() ?? ''] ?? 1))
}
