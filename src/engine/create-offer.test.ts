import { describe, expect, test } from 'vitest'
import { createOffer, moveOffer } from './create-offer.ts'

describe('moveOffer', () => {
  const home = { ...createOffer('bengaluru', 1_800_000, 'shared'), bonus: 200_000, relocationCost: 60_000 }

  test('keeps pay within one currency and takes the new city costs', () => {
    const moved = moveOffer(home, 'mumbai')
    expect(moved).toMatchObject({ city: 'mumbai', baseSalary: 1_800_000, bonus: 200_000, housing: 'shared' })
    expect(moved.expenses.housing).toBe(22_000)
  })
  test('converts pay to the nearest thousand across currencies', () => {
    const moved = moveOffer(home, 'amsterdam')
    expect(moved).toMatchObject({ baseSalary: 18_000, bonus: 2_000, relocationCost: 4_500, inflation: 2.5 })
  })
  test('a home offer still has no moving cost after a move', () => {
    expect(moveOffer({ ...home, relocationCost: 0 }, 'london').relocationCost).toBe(0)
  })
  test('San Francisco starts with Californian tax', () => {
    expect(moveOffer(home, 'san-francisco').tax.usState).toBe('california')
    expect(moveOffer(home, 'new-york').tax.usState).toBe('new-york-city')
  })
})
