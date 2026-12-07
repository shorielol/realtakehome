import { getCity } from '../data/cities.ts'
import type { OfferInput, TaxOptions as TaxOptionValues } from '../engine/types.ts'
import { LIMITS } from '../state/url-state.ts'
import { MoneyField } from './money-field.tsx'
import { ParamSlider } from './param-slider.tsx'
import { SegmentedControl } from './segmented-control.tsx'
import { Toggle } from './toggle.tsx'

interface TaxOptionsProps {
  offer: OfferInput
  onChange: (options: Partial<TaxOptionValues>) => void
}

const MAX_AGE_ON_SLIDER = 35

function IndiaOptions({ offer, onChange }: TaxOptionsProps) {
  const { indiaEpf, indiaOldRegimeDeductions, indiaRegime } = offer.tax
  return (
    <>
      <SegmentedControl
        label="Tax regime"
        options={[
          { value: 'new', label: 'New' },
          { value: 'old', label: 'Old' },
        ]}
        value={indiaRegime}
        onChange={(value) => onChange({ indiaRegime: value })}
      />
      {indiaRegime === 'old' ? (
        <MoneyField
          label="Deductions (80C, 80D, HRA)"
          value={indiaOldRegimeDeductions}
          currency="INR"
          onChange={(value) => onChange({ indiaOldRegimeDeductions: value })}
        />
      ) : null}
      <Toggle label="Pay into EPF" hint="12% of basic, with basic at half of pay" isOn={indiaEpf} onChange={(value) => onChange({ indiaEpf: value })} />
    </>
  )
}

function NetherlandsOptions({ offer, onChange }: TaxOptionsProps) {
  const { dutchAge, dutchExpatRuling, dutchMastersUnder30, dutchStartYear } = offer.tax
  return (
    <>
      <SegmentedControl
        label="First tax year"
        options={[
          { value: 2026, label: '2026' },
          { value: 2027, label: '2027' },
        ]}
        value={dutchStartYear}
        onChange={(value) => onChange({ dutchStartYear: value })}
      />
      <Toggle
        label="Expat ruling"
        hint="30% tax-free in 2026, 27% from 2027, for five years"
        isOn={dutchExpatRuling}
        onChange={(value) => onChange({ dutchExpatRuling: value })}
      />
      {dutchExpatRuling ? (
        <Toggle
          label="Under 30 with a master's"
          hint="Lowers the salary floor until you turn 30"
          isOn={dutchMastersUnder30}
          onChange={(value) => onChange({ dutchMastersUnder30: value })}
        />
      ) : null}
      {dutchExpatRuling && dutchMastersUnder30 ? (
        <ParamSlider
          label="Your age in year 1"
          value={dutchAge}
          min={LIMITS.age.min}
          max={MAX_AGE_ON_SLIDER}
          step={1}
          valueText={String(dutchAge)}
          onChange={(value) => onChange({ dutchAge: value })}
        />
      ) : null}
    </>
  )
}

export function TaxOptions(props: TaxOptionsProps) {
  const { offer, onChange } = props
  switch (getCity(offer.city).jurisdiction) {
    case 'india':
      return <IndiaOptions {...props} />
    case 'netherlands':
      return <NetherlandsOptions {...props} />
    case 'united-kingdom':
      return <p className="text-[13px] text-zinc-500">Income tax and National Insurance for England, Wales and Northern Ireland.</p>
    case 'singapore':
      return (
        <SegmentedControl
          label="Status"
          options={[
            { value: 'employment-pass', label: 'Employment Pass' },
            { value: 'citizen-or-pr', label: 'Citizen or PR' },
          ]}
          value={offer.tax.singaporeStatus}
          onChange={(value) => onChange({ singaporeStatus: value })}
        />
      )
    case 'united-states':
      return (
        <SegmentedControl
          label="State tax"
          options={[
            { value: 'new-york-city', label: 'NY + NYC' },
            { value: 'california', label: 'California' },
            { value: 'no-income-tax', label: 'TX or WA' },
          ]}
          value={offer.tax.usState}
          onChange={(value) => onChange({ usState: value })}
        />
      )
  }
}
