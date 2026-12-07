const NICE_STEPS = [1, 2, 2.5, 5, 10]

/** Round axis values that cover the range and always include zero. */
export function niceTicks(min: number, max: number, count = 5): readonly number[] {
  const low = Math.min(0, min)
  const high = Math.max(0, max)
  if (high === low) return [0, 1]
  const rough = (high - low) / count
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = (NICE_STEPS.find((nice) => nice * magnitude >= rough) ?? 10) * magnitude
  const first = Math.floor(low / step)
  const last = Math.ceil(high / step)
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}
