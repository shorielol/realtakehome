import { expect, test } from 'vitest'
import { niceTicks } from './ticks.ts'

test('covers the range with round steps', () => {
  expect(niceTicks(0, 97)).toEqual([0, 20, 40, 60, 80, 100])
})
test('includes zero and negative values', () => {
  const ticks = niceTicks(-7, 41)
  expect(ticks).toContain(0)
  expect(ticks[0]).toBeLessThanOrEqual(-7)
  expect(ticks.at(-1)).toBeGreaterThanOrEqual(41)
})
test('survives a flat range', () => {
  expect(niceTicks(0, 0)).toEqual([0, 1])
})
