import { useState } from 'react'
import type { OfferResult } from '../engine/offer-evaluator.ts'
import type { CurrencyCode } from '../engine/types.ts'
import { convert } from '../engine/currency.ts'
import { formatCompact, formatMoney } from '../lib/format.ts'
import { niceTicks } from '../lib/ticks.ts'
import { useElementWidth } from '../lib/use-element-width.ts'
import { CHART_COLORS, offerColor } from './theme.ts'

const MONTHS = 12
const HEIGHT = 320
const MARGIN = { top: 24, right: 12, bottom: 52, left: 56 }
const MAX_BAR = 40
const CORNER = 3

interface Step {
  label: string
  from: number
  to: number
  color: string
}

/** Monthly steps from gross pay down to surplus, in the anchor currency. */
function stepsFor({ currency, monthlyCosts, monthlyNet, monthlySurplus, tax }: OfferResult, anchor: CurrencyCode): readonly Step[] {
  const inAnchor = (amount: number) => convert(amount, currency, anchor)
  const gross = inAnchor(tax.gross / MONTHS)
  const afterTax = inAnchor((tax.gross - tax.totalTax) / MONTHS)
  const net = inAnchor(monthlyNet)
  const surplus = inAnchor(monthlySurplus)
  return [
    { label: 'Gross', from: 0, to: gross, color: CHART_COLORS.gross },
    { label: 'Tax', from: gross, to: afterTax, color: CHART_COLORS.tax },
    ...(tax.retirement > 0 ? [{ label: currency === 'SGD' ? 'CPF' : 'EPF', from: afterTax, to: net, color: CHART_COLORS.retirement }] : []),
    { label: 'Living', from: net, to: net - inAnchor(monthlyCosts), color: CHART_COLORS.living },
    { label: surplus < 0 ? 'Short' : 'Keep', from: 0, to: surplus, color: surplus < 0 ? CHART_COLORS.tax : CHART_COLORS.surplus },
  ]
}

interface WaterfallChartProps {
  names: readonly string[]
  results: readonly OfferResult[]
  anchor: CurrencyCode
}

export function WaterfallChart({ names, results, anchor }: WaterfallChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>(600)
  const [hovered, setHovered] = useState<string | null>(null)
  const groups = results.map((result) => stepsFor(result, anchor))
  const values = groups.flat().flatMap((step) => [step.from, step.to])
  const ticks = niceTicks(Math.min(...values), Math.max(...values))
  const low = ticks[0]!
  const high = ticks.at(-1)!
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const y = (value: number) => MARGIN.top + ((high - value) / (high - low)) * plotHeight
  const groupWidth = (width - MARGIN.left - MARGIN.right) / groups.length
  const summary = results
    .map((result, index) => `${names[index]}: ${formatMoney(result.monthlySurplusAnchor, anchor)} left each month`)
    .join('. ')

  return (
    <div ref={ref}>
      <svg width={width} height={HEIGHT} role="img" aria-label={`Monthly pay broken down. ${summary}.`} className="block">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={MARGIN.left} x2={width} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? CHART_COLORS.zero : CHART_COLORS.grid} />
            <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="numeric" fontSize={11} fill={CHART_COLORS.soft}>
              {formatCompact(tick, anchor)}
            </text>
          </g>
        ))}
        {groups.map((steps, groupIndex) => {
          const left = MARGIN.left + groupIndex * groupWidth + groupWidth * 0.04
          const band = (groupWidth * 0.92) / steps.length
          const bar = Math.min(MAX_BAR, band - 6)
          return (
            <g key={names[groupIndex]}>
              {steps.map((step, stepIndex) => {
                const key = `${groupIndex}-${step.label}`
                const centre = left + band * (stepIndex + 0.5)
                const top = y(Math.max(step.from, step.to))
                const barHeight = Math.max(1, Math.abs(y(step.from) - y(step.to)))
                const next = steps[stepIndex + 1]
                const amount = step.to - step.from
                const isEnd = stepIndex === 0 || stepIndex === steps.length - 1
                return (
                  <g key={step.label} onPointerEnter={() => setHovered(key)} onPointerLeave={() => setHovered(null)}>
                    <rect x={centre - band / 2} y={MARGIN.top} width={band} height={plotHeight} fill="transparent" />
                    <rect
                      x={centre - bar / 2}
                      y={top}
                      width={bar}
                      height={barHeight}
                      rx={Math.min(CORNER, barHeight / 2)}
                      fill={step.color}
                      opacity={hovered === null || hovered === key ? 1 : 0.45}
                    />
                    {next && stepIndex < steps.length - 2 ? (
                      <line x1={centre + bar / 2} x2={centre + band - bar / 2} y1={y(step.to)} y2={y(step.to)} stroke={CHART_COLORS.zero} />
                    ) : null}
                    {isEnd || hovered === key ? (
                      <text x={centre - bar / 2} y={top - 7} className="numeric" fontSize={12} fontWeight={500} fill={CHART_COLORS.ink}>
                        {formatCompact(amount, anchor)}
                      </text>
                    ) : null}
                    <text x={centre} y={HEIGHT - MARGIN.bottom + 18} textAnchor="middle" fontSize={11} fill={CHART_COLORS.soft}>
                      {step.label}
                    </text>
                  </g>
                )
              })}
              <circle cx={left + 8} cy={HEIGHT - 12} r={4} fill={offerColor(groupIndex)} />
              <text x={left + 18} y={HEIGHT - 12} dy="0.35em" fontSize={13} fontWeight={500} fill={CHART_COLORS.ink}>
                {names[groupIndex]}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
