import { X } from 'lucide-react'
import { useId } from 'react'
import { offerColor, OFFER_LETTERS } from '../charts/theme.ts'
import { CITIES, getCity, isCityId } from '../data/cities.ts'
import { moveOffer } from '../engine/create-offer.ts'
import type { OfferResult } from '../engine/offer-evaluator.ts'
import { defaultExpenses } from '../engine/ppp-baskets.ts'
import type { CityBasket, CurrencyCode, MonthlyExpenses, OfferInput } from '../engine/types.ts'
import { formatMoney } from '../lib/format.ts'
import { withHousing } from '../state/use-comparison.ts'
import { MoneyField } from './money-field.tsx'
import { ParamSlider } from './param-slider.tsx'
import { Payslip } from './payslip.tsx'
import { SegmentedControl } from './segmented-control.tsx'
import { TaxOptions } from './tax-options.tsx'
import { Toggle } from './toggle.tsx'

const EXPENSE_LABELS: readonly { key: keyof MonthlyExpenses; label: string }[] = [
  { key: 'housing', label: 'Rent' },
  { key: 'food', label: 'Food and dining' },
  { key: 'transitUtilities', label: 'Transit and utilities' },
  { key: 'healthLifestyle', label: 'Health and lifestyle' },
]
const SLIDER_HEADROOM = 2.5

interface OfferCardProps {
  index: number
  offer: OfferInput
  result: OfferResult
  anchor: CurrencyCode
  home: CityBasket | null
  onChange: (offer: OfferInput) => void
  onRemove: (() => void) | null
}

function ExpenseSliders({ offer, currency, onChange }: Pick<OfferCardProps, 'offer' | 'onChange'> & { currency: CurrencyCode }) {
  const standard = defaultExpenses(offer.city, 'city-centre')
  const step = currency === 'INR' ? 500 : 10
  return EXPENSE_LABELS.map(({ key, label }) => {
    const value = offer.expenses[key]
    const setValue = (next: number) => onChange({ ...offer, expenses: { ...offer.expenses, [key]: next } })
    return (
      <ParamSlider
        key={key}
        label={label}
        value={value}
        min={0}
        max={Math.max(standard[key] * SLIDER_HEADROOM, value)}
        step={step}
        valueText={formatMoney(value, currency)}
        onChange={setValue}
      >
        <MoneyField label={`${label} amount`} isLabelHidden value={value} currency={currency} onChange={setValue} />
      </ParamSlider>
    )
  })
}

function GrowthAssumptions({ offer, currency, onChange }: Pick<OfferCardProps, 'offer' | 'onChange'> & { currency: CurrencyCode }) {
  return (
    <details className="group">
      <summary className="text-[13px] text-soft hover:text-ink">Growth and moving costs</summary>
      <div className="mt-3 space-y-2">
        <ParamSlider
          label="Salary growth a year"
          value={offer.salaryGrowth}
          min={0}
          max={20}
          step={0.5}
          valueText={`${offer.salaryGrowth}%`}
          onChange={(salaryGrowth) => onChange({ ...offer, salaryGrowth })}
        />
        <ParamSlider
          label="Local inflation a year"
          value={offer.inflation}
          min={0}
          max={12}
          step={0.5}
          valueText={`${offer.inflation}%`}
          onChange={(inflation) => onChange({ ...offer, inflation })}
        />
        <MoneyField
          label="One-off cost to move"
          value={offer.relocationCost}
          currency={currency}
          onChange={(relocationCost) => onChange({ ...offer, relocationCost })}
        />
      </div>
    </details>
  )
}

export function OfferCard({ index, offer, result, anchor, home, onChange, onRemove }: OfferCardProps) {
  const cityFieldId = useId()
  const { currency, name } = getCity(offer.city)
  const letter = OFFER_LETTERS[index]
  return (
    <section
      aria-label={`Offer ${letter}, ${name}`}
      className="row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0 rounded-xl border border-line bg-raised"
    >
      <div>
        <div className="flex items-center gap-3 px-5 pt-4">
          <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: offerColor(index) }} />
          <label htmlFor={cityFieldId} className="sr-only">
            City for offer {letter}
          </label>
          <select
            id={cityFieldId}
            value={offer.city}
            onChange={(event) => {
              if (isCityId(event.target.value)) onChange(moveOffer(offer, event.target.value))
            }}
            className="font-display mr-auto -ml-1 min-w-0 rounded bg-raised py-1 pr-1 text-xl font-semibold [field-sizing:content]"
          >
            {CITIES.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          <span className="text-[13px] text-faint">Offer {letter}</span>
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove offer ${letter}`}
              className="-mr-1 rounded p-1.5 text-soft hover:text-ink"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>

        <div className="space-y-4 px-5 pt-3 pb-5">
          <MoneyField
            label="Gross pay a year"
            size="large"
            value={offer.baseSalary}
            currency={currency}
            onChange={(baseSalary) => onChange({ ...offer, baseSalary })}
          />
          <div className="space-y-2">
            <MoneyField
              label="Bonus and vested equity"
              value={offer.bonus}
              currency={currency}
              onChange={(bonus) => onChange({ ...offer, bonus })}
            />
            {offer.bonus > 0 ? (
              <Toggle label="Count the bonus" isOn={offer.includeBonus} onChange={(includeBonus) => onChange({ ...offer, includeBonus })} />
            ) : null}
            <TaxOptions offer={offer} onChange={(options) => onChange({ ...offer, tax: { ...offer.tax, ...options } })} />
          </div>
          <div className="space-y-1.5 border-t border-line pt-4">
            <SegmentedControl
              label="Housing"
              options={[
                { value: 'city-centre', label: 'Own flat, centre' },
                { value: 'shared', label: 'Shared or suburb' },
              ]}
              value={offer.housing}
              onChange={(housing) => onChange(withHousing(offer, housing))}
            />
            <ExpenseSliders offer={offer} currency={currency} onChange={onChange} />
          </div>
          <GrowthAssumptions offer={offer} currency={currency} onChange={onChange} />
        </div>
      </div>

      <Payslip result={result} anchor={anchor} home={home} />
    </section>
  )
}
