import type { ProjectionSettings } from '../engine/types.ts'
import { LIMITS } from '../state/url-state.ts'
import { ParamSlider } from './param-slider.tsx'
import { SegmentedControl } from './segmented-control.tsx'

interface ProjectionControlsProps {
  settings: ProjectionSettings
  onChange: (settings: Partial<ProjectionSettings>) => void
}

const signed = (value: number): string => (value > 0 ? `+${value}%` : value < 0 ? `−${Math.abs(value)}%` : '0%')

export function ProjectionControls({ settings, onChange }: ProjectionControlsProps) {
  const { anchor, fxShock, horizonYears, portfolioReturn, returnBasis } = settings
  return (
    <div className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
      <ParamSlider
        label="Years"
        value={horizonYears}
        min={LIMITS.horizon.min}
        max={LIMITS.horizon.max}
        step={1}
        valueText={horizonYears === 1 ? '1 year' : `${horizonYears} years`}
        onChange={(value) => onChange({ horizonYears: value })}
      />
      <div>
        <ParamSlider
          label="Return on savings"
          value={portfolioReturn}
          min={LIMITS.portfolioReturn.min}
          max={LIMITS.portfolioReturn.max}
          step={0.5}
          valueText={`${portfolioReturn}% a year`}
          onChange={(value) => onChange({ portfolioReturn: value })}
        />
        <SegmentedControl
          label="Return basis"
          isLabelHidden
          options={[
            { value: 'nominal', label: 'Nominal' },
            { value: 'real', label: 'Above inflation' },
          ]}
          value={returnBasis}
          onChange={(value) => onChange({ returnBasis: value })}
        />
      </div>
      <ParamSlider
        label={`Foreign currency against ${anchor}`}
        value={fxShock}
        min={LIMITS.fxShock.min}
        max={LIMITS.fxShock.max}
        step={1}
        valueText={signed(fxShock)}
        onChange={(value) => onChange({ fxShock: value })}
      />
    </div>
  )
}
