import { useState, type PointerEvent } from 'react'
import type { OfferResult } from '../engine/offer-evaluator.ts'
import type { ProjectionSettings } from '../engine/types.ts'
import type { LeadChange } from '../engine/verdict.ts'
import { formatCompact, formatMoney } from '../lib/format.ts'
import { niceTicks } from '../lib/ticks.ts'
import { useElementWidth } from '../lib/use-element-width.ts'
import { CHART_COLORS, offerColor } from './theme.ts'

const MONTHS = 12
const HEIGHT = 320
const MARGIN = { top: 24, right: 76, bottom: 32, left: 56 }
const LABEL_GAP = 16
const TOOLTIP_WIDTH = 200

interface WealthChartProps {
  names: readonly string[]
  results: readonly OfferResult[]
  settings: ProjectionSettings
  leadChange: LeadChange | null
}

/** Pushes end labels apart just enough to stay legible, keeping their order. */
function spreadLabels(positions: readonly number[]): readonly number[] {
  const order = positions.map((_, index) => index).toSorted((a, b) => positions[a]! - positions[b]!)
  const spread = [...positions]
  order.forEach((current, rank) => {
    const above = order[rank - 1]
    if (above !== undefined) spread[current] = Math.max(spread[current]!, spread[above]! + LABEL_GAP)
  })
  return spread
}

export function WealthChart({ names, results, settings, leadChange }: WealthChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>(600)
  const [hoverMonth, setHoverMonth] = useState<number | null>(null)
  const { anchor, horizonYears } = settings
  const totalMonths = horizonYears * MONTHS
  const series = results.map((result) => result.projection.monthlyWealthAnchor)
  const ticks = niceTicks(Math.min(...series.flat()), Math.max(...series.flat()))
  const low = ticks[0]!
  const high = ticks.at(-1)!
  const plotWidth = width - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const x = (month: number) => MARGIN.left + (month / totalMonths) * plotWidth
  const y = (value: number) => MARGIN.top + ((high - value) / (high - low)) * plotHeight
  const pathOf = (values: readonly number[]) =>
    values.map((value, month) => `${month === 0 ? 'M' : 'L'}${x(month).toFixed(1)},${y(value).toFixed(1)}`).join('')
  const labelPositions = spreadLabels(series.map((values) => y(values.at(-1)!)))

  const crossing = leadChange ? wealthAt(series[leadChange.overtakerIndex]!, leadChange.year * MONTHS) : null
  const handleMove = (event: PointerEvent<SVGSVGElement>) => {
    const { left } = event.currentTarget.getBoundingClientRect()
    const month = Math.round(((event.clientX - left - MARGIN.left) / plotWidth) * totalMonths)
    setHoverMonth(Math.min(totalMonths, Math.max(0, month)))
  }
  const activeMonth = hoverMonth === null ? null : Math.min(hoverMonth, totalMonths)
  const tooltipLeft = activeMonth === null ? 0 : x(activeMonth) + (x(activeMonth) > width / 2 ? -TOOLTIP_WIDTH - 12 : 12)
  const summary = results.map((result, index) => `${names[index]} ${formatMoney(result.finalWealthAnchor, anchor)}`).join(', ')

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`Net worth after ${horizonYears} years: ${summary}.`}
        className="block touch-pan-y"
        onPointerMove={handleMove}
        onPointerLeave={() => setHoverMonth(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? CHART_COLORS.zero : CHART_COLORS.grid} />
            <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="numeric" fontSize={11} fill={CHART_COLORS.soft}>
              {formatCompact(tick, anchor)}
            </text>
          </g>
        ))}
        {Array.from({ length: horizonYears + 1 }, (_, year) => (
          <text key={year} x={x(year * MONTHS)} y={HEIGHT - 10} textAnchor="middle" className="numeric" fontSize={11} fill={CHART_COLORS.soft}>
            {year === 0 ? 'Start' : `Y${year}`}
          </text>
        ))}
        {series.map((values, index) => (
          <path key={names[index]} d={`${pathOf(values)}L${x(totalMonths)},${y(0)}L${x(0)},${y(0)}Z`} fill={offerColor(index)} opacity={0.08} />
        ))}
        {series.map((values, index) => (
          <path key={names[index]} d={pathOf(values)} fill="none" stroke={offerColor(index)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {series.map((values, index) => (
          <g key={names[index]}>
            <circle cx={x(totalMonths)} cy={y(values.at(-1)!)} r={4.5} fill={offerColor(index)} stroke={CHART_COLORS.surface} strokeWidth={2} />
            <text x={x(totalMonths) + 10} y={labelPositions[index]} dy="0.32em" className="numeric" fontSize={12} fontWeight={500} fill={CHART_COLORS.ink}>
              {formatCompact(values.at(-1)!, anchor)}
            </text>
          </g>
        ))}
        {leadChange && crossing !== null ? (
          <g data-testid="crossover">
            <line x1={x(leadChange.year * MONTHS)} x2={x(leadChange.year * MONTHS)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke={CHART_COLORS.soft} />
            <circle cx={x(leadChange.year * MONTHS)} cy={y(crossing)} r={5} fill={CHART_COLORS.ink} stroke={CHART_COLORS.surface} strokeWidth={2} />
            <text
              x={x(leadChange.year * MONTHS) + (leadChange.year > horizonYears / 2 ? -8 : 8)}
              y={MARGIN.top + 4}
              textAnchor={leadChange.year > horizonYears / 2 ? 'end' : 'start'}
              fontSize={12}
              fontWeight={500}
              fill={CHART_COLORS.ink}
            >
              {names[leadChange.overtakerIndex]} overtakes, year {leadChange.year.toFixed(1)}
            </text>
          </g>
        ) : null}
        {activeMonth !== null ? (
          <g pointerEvents="none">
            <line x1={x(activeMonth)} x2={x(activeMonth)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke={CHART_COLORS.zero} />
            {series.map((values, index) => (
              <circle key={names[index]} cx={x(activeMonth)} cy={y(values[activeMonth]!)} r={4} fill={offerColor(index)} stroke={CHART_COLORS.surface} strokeWidth={2} />
            ))}
          </g>
        ) : null}
      </svg>
      {activeMonth !== null ? (
        <div
          className="pointer-events-none absolute top-6 rounded-md border border-line bg-field px-3 py-2 text-xs"
          style={{ left: tooltipLeft, width: TOOLTIP_WIDTH }}
        >
          <p className="mb-1 text-soft">
            Year {Math.floor(activeMonth / MONTHS)}, month {activeMonth % MONTHS}
          </p>
          {series.map((values, index) => (
            <p key={names[index]} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: offerColor(index) }} />
              <span className="truncate">{names[index]}</span>
              <span className="numeric ml-auto">{formatCompact(values[activeMonth]!, anchor)}</span>
            </p>
          ))}
        </div>
      ) : null}
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {names.map((name, index) => (
          <li key={name} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-4 rounded" style={{ background: offerColor(index) }} />
            {name}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Wealth at a fractional month, on the straight line the chart draws. */
function wealthAt(values: readonly number[], month: number): number {
  const before = Math.floor(month)
  const start = values[before] ?? 0
  const end = values[before + 1] ?? start
  return start + (end - start) * (month - before)
}
