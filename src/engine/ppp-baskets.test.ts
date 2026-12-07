import { describe, expect, test } from 'vitest'
import { CITIES } from '../data/cities.ts'
import { convert } from './currency.ts'
import { cityPppRate, standardBasketCost } from './ppp-baskets.ts'

describe('currency conversion', () => {
  test('round trips and crosses through the dollar', () => {
    expect(convert(100, 'EUR', 'EUR')).toBe(100)
    expect(convert(1, 'USD', 'INR')).toBeCloseTo(92.73, 6)
    expect(convert(convert(58_000, 'EUR', 'INR'), 'INR', 'EUR')).toBeCloseTo(58_000, 6)
  })
})

describe('city purchasing power', () => {
  test('the standard basket is the city-centre one', () => {
    expect(standardBasketCost('bengaluru')).toBe(55_000)
    expect(standardBasketCost('amsterdam')).toBe(3_350)
  })
  test('is the geometric mean of national PPP and the basket ratio', () => {
    const national = 19.838916 / 0.767344
    const basket = 55_000 / 3_350
    expect(cityPppRate('amsterdam', 'bengaluru')).toBeCloseTo(Math.sqrt(national * basket), 6)
  })
  test('is 1 for the same city, reverses cleanly and is transitive', () => {
    for (const { id } of CITIES) {
      expect(cityPppRate(id, id)).toBeCloseTo(1, 12)
      expect(cityPppRate(id, 'london') * cityPppRate('london', id)).toBeCloseTo(1, 12)
      expect(cityPppRate(id, 'london') * cityPppRate('london', 'pune')).toBeCloseTo(cityPppRate(id, 'pune'), 9)
    }
  })
  test('separates two cities that share a currency', () => {
    expect(cityPppRate('mumbai', 'pune')).toBeCloseTo(Math.sqrt(46_000 / 79_000), 9)
  })
})
