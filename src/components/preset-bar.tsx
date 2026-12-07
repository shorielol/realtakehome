import { PRESETS, type Preset } from '../data/presets.ts'
import type { HousingType, OfferInput } from '../engine/types.ts'
import { SegmentedControl } from './segmented-control.tsx'

interface PresetBarProps {
  offers: readonly OfferInput[]
  onSelect: (preset: Preset) => void
  onHousingChange: (housing: HousingType) => void
}

/** A preset stays marked while its cities and pay are untouched. */
const isActive = (preset: Preset, offers: readonly OfferInput[]): boolean =>
  preset.offers.length === offers.length &&
  preset.offers.every(({ city, baseSalary }, index) => city === offers[index]?.city && baseSalary === offers[index]?.baseSalary)

export function PresetBar({ offers, onSelect, onHousingChange }: PresetBarProps) {
  const [first] = offers
  const sharedHousing = first && offers.every((offer) => offer.housing === first.housing) ? first.housing : null
  return (
    <div className="flex flex-col gap-3 border-y border-line py-3 xl:flex-row xl:items-center xl:justify-between">
      <div role="group" aria-label="Example comparisons" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0">
        {PRESETS.map((preset) => {
          const isSelected = isActive(preset, offers)
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(preset)}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-left transition-colors ${
                isSelected ? 'border-zinc-400 bg-raised' : 'border-line hover:border-zinc-600'
              }`}
            >
              <span className="block text-[13px] font-medium">{preset.title}</span>
              <span className="numeric block text-xs text-soft">{preset.detail}</span>
            </button>
          )
        })}
      </div>
      <SegmentedControl
        label="Housing everywhere"
        options={[
          { value: 'city-centre', label: 'Own flat, centre' },
          { value: 'shared', label: 'Shared or suburb' },
        ]}
        value={sharedHousing}
        onChange={onHousingChange}
      />
    </div>
  )
}
