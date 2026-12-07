import { describe, expect, test } from 'vitest'
import { formatCompact, formatMoney, formatPercent, formatSignedMoney, parseAmount } from './format.ts'

describe('format', () => {
  test('groups rupees in lakh and crore', () => {
    expect(formatMoney(1_800_000, 'INR')).toBe('₹18,00,000')
    expect(formatMoney(58_000, 'EUR')).toBe('€58,000')
    expect(formatMoney(84_000, 'SGD')).toBe('S$84,000')
  })
  test('puts the minus sign before the currency and never prints minus zero', () => {
    expect(formatMoney(-1_250, 'GBP')).toBe('−£1,250')
    expect(formatMoney(-0.2, 'GBP')).toBe('£0')
    expect(formatSignedMoney(300, 'USD')).toBe('+$300')
    expect(formatSignedMoney(-300, 'USD')).toBe('−$300')
  })
  test.each([
    [12_345_678, 'INR', '₹1.23Cr'],
    [1_650_000, 'INR', '₹16.5L'],
    [95_000, 'INR', '₹95k'],
    [9_995_000, 'INR', '₹99.95L'],
    [1_250_000, 'USD', '$1.25M'],
    [58_400, 'EUR', '€58.4k'],
    [-640, 'EUR', '−€640'],
    [0, 'GBP', '£0'],
  ] as const)('compacts %d %s', (amount, currency, expected) => {
    expect(formatCompact(amount, currency)).toBe(expected)
  })
  test('formats percentages', () => {
    expect(formatPercent(0.1234)).toBe('12.3%')
    expect(formatPercent(-0.05)).toBe('−5.0%')
  })
  test('reads typed amounts', () => {
    expect(parseAmount('18,00,000')).toBe(1_800_000)
    expect(parseAmount(' €58,000 ')).toBe(58_000)
    expect(parseAmount('58.5k')).toBe(58_500)
    expect(parseAmount('16.5 LPA')).toBe(1_650_000)
    expect(parseAmount('1.2cr')).toBe(12_000_000)
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('')).toBe(0)
    expect(parseAmount('abc')).toBeNull()
  })
})
