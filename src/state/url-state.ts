import { isCityId } from '../data/cities.ts'
import { EXCHANGE_RATES } from '../data/market-data.ts'
import { PRESETS } from '../data/presets.ts'
import { createOffer } from '../engine/create-offer.ts'
import { defaultExpenses } from '../engine/ppp-baskets.ts'
import type { CurrencyCode, OfferInput, ProjectionSettings } from '../engine/types.ts'

/**
 * Link format: offers=bengaluru_p1800000~amsterdam_p58000_x1&anchor=INR&horizon=5&return=8
 * Offers are split by "~" and fields by "_". Each field is one letter and a value, and fields at
 * their default are left out. Only characters that survive unescaped in a URL are used.
 */
export interface ComparisonState {
  offers: readonly OfferInput[]
  settings: ProjectionSettings
}

export const MIN_OFFERS = 2
export const MAX_OFFERS = 3
export const LIMITS = {
  money: { min: 0, max: 1e10 },
  growth: { min: -10, max: 30 },
  age: { min: 18, max: 70 },
  horizon: { min: 1, max: 10 },
  portfolioReturn: { min: 0, max: 20 },
  fxShock: { min: -20, max: 20 },
} as const

export const defaultComparison: ComparisonState = {
  offers: PRESETS[0]!.offers,
  settings: { anchor: 'INR', horizonYears: 5, portfolioReturn: 8, returnBasis: 'nominal', fxShock: 0 },
}

interface Range {
  min: number
  max: number
}

/** One letter of the link, with how to read it from an offer and apply it to one. */
interface Field {
  key: string
  read: (offer: OfferInput) => string
  /** Returns null when the value makes no sense. */
  apply: (offer: OfferInput, value: string) => OfferInput | null
}

function parseNumber(value: string, { min, max }: Range): number | null {
  if (!/^-?\d+(\.\d+)?$/.test(value)) return null
  return Math.min(max, Math.max(min, Number(value)))
}

function numberField(
  key: string,
  range: Range,
  read: (offer: OfferInput) => number,
  write: (offer: OfferInput, value: number) => OfferInput,
): Field {
  return {
    key,
    read: (offer) => String(read(offer)),
    apply: (offer, value) => {
      const parsed = parseNumber(value, range)
      return parsed === null ? null : write(offer, parsed)
    },
  }
}

/** A choice between named values, stored as its position in the list. */
function choiceField<T>(
  key: string,
  choices: readonly T[],
  read: (offer: OfferInput) => T,
  write: (offer: OfferInput, value: T) => OfferInput,
): Field {
  return {
    key,
    read: (offer) => String(choices.indexOf(read(offer))),
    apply: (offer, value) => {
      const choice = /^\d$/.test(value) ? choices[Number(value)] : undefined
      return choice === undefined ? null : write(offer, choice)
    },
  }
}

const withTax = (offer: OfferInput, tax: Partial<OfferInput['tax']>): OfferInput => ({
  ...offer,
  tax: { ...offer.tax, ...tax },
})
const withExpenses = (offer: OfferInput, expenses: Partial<OfferInput['expenses']>): OfferInput => ({
  ...offer,
  expenses: { ...offer.expenses, ...expenses },
})
const OFF_ON = [false, true] as const

/** Housing comes before the expenses because choosing it resets the rent. */
const FIELDS: readonly Field[] = [
  choiceField('h', ['city-centre', 'shared'] as const, (offer) => offer.housing, (offer, housing) => ({
    ...offer,
    housing,
    expenses: { ...offer.expenses, housing: defaultExpenses(offer.city, housing).housing },
  })),
  numberField('b', LIMITS.money, (offer) => offer.bonus, (offer, bonus) => ({ ...offer, bonus })),
  choiceField('z', [true, false] as const, (offer) => offer.includeBonus, (offer, includeBonus) => ({ ...offer, includeBonus })),
  numberField('r', LIMITS.money, (offer) => offer.expenses.housing, (offer, housing) => withExpenses(offer, { housing })),
  numberField('f', LIMITS.money, (offer) => offer.expenses.food, (offer, food) => withExpenses(offer, { food })),
  numberField('t', LIMITS.money, (offer) => offer.expenses.transitUtilities, (offer, transitUtilities) => withExpenses(offer, { transitUtilities })),
  numberField('l', LIMITS.money, (offer) => offer.expenses.healthLifestyle, (offer, healthLifestyle) => withExpenses(offer, { healthLifestyle })),
  numberField('m', LIMITS.money, (offer) => offer.relocationCost, (offer, relocationCost) => ({ ...offer, relocationCost })),
  numberField('g', LIMITS.growth, (offer) => offer.salaryGrowth, (offer, salaryGrowth) => ({ ...offer, salaryGrowth })),
  numberField('i', LIMITS.growth, (offer) => offer.inflation, (offer, inflation) => ({ ...offer, inflation })),
  choiceField('o', ['new', 'old'] as const, (offer) => offer.tax.indiaRegime, (offer, indiaRegime) => withTax(offer, { indiaRegime })),
  numberField('d', LIMITS.money, (offer) => offer.tax.indiaOldRegimeDeductions, (offer, indiaOldRegimeDeductions) => withTax(offer, { indiaOldRegimeDeductions })),
  choiceField('k', OFF_ON, (offer) => offer.tax.indiaEpf, (offer, indiaEpf) => withTax(offer, { indiaEpf })),
  choiceField('x', OFF_ON, (offer) => offer.tax.dutchExpatRuling, (offer, dutchExpatRuling) => withTax(offer, { dutchExpatRuling })),
  choiceField('u', OFF_ON, (offer) => offer.tax.dutchMastersUnder30, (offer, dutchMastersUnder30) => withTax(offer, { dutchMastersUnder30 })),
  numberField('a', LIMITS.age, (offer) => offer.tax.dutchAge, (offer, dutchAge) => withTax(offer, { dutchAge })),
  choiceField('y', [2026, 2027] as const, (offer) => offer.tax.dutchStartYear, (offer, dutchStartYear) => withTax(offer, { dutchStartYear })),
  choiceField('c', ['employment-pass', 'citizen-or-pr'] as const, (offer) => offer.tax.singaporeStatus, (offer, singaporeStatus) => withTax(offer, { singaporeStatus })),
  choiceField('s', ['new-york-city', 'california', 'no-income-tax'] as const, (offer) => offer.tax.usState, (offer, usState) => withTax(offer, { usState })),
]
const PAY_KEY = 'p'

function serializeOffer(offer: OfferInput): string {
  const baseline = createOffer(offer.city, offer.baseSalary, offer.housing)
  const centre = createOffer(offer.city, offer.baseSalary)
  const changed = FIELDS.filter(({ key, read }) => read(offer) !== read(key === 'h' ? centre : baseline))
  return [offer.city, `${PAY_KEY}${offer.baseSalary}`, ...changed.map(({ key, read }) => `${key}${read(offer)}`)].join('_')
}

interface Parsed<T> {
  value: T
  isDamaged: boolean
}

function parseOffer(text: string): Parsed<OfferInput> | null {
  const [city = '', ...parts] = text.split('_')
  if (!isCityId(city)) return null
  const values = new Map(parts.map((part) => [part.charAt(0), part.slice(1)]))
  const baseSalary = parseNumber(values.get(PAY_KEY) ?? '', LIMITS.money)
  if (baseSalary === null) return null

  let offer = createOffer(city, baseSalary)
  let isDamaged = false
  for (const { key, apply } of FIELDS) {
    const value = values.get(key)
    if (value === undefined) continue
    const next = apply(offer, value)
    if (next) offer = next
    else isDamaged = true
  }
  return { value: offer, isDamaged }
}

function parseOffers(text: string | null): Parsed<readonly OfferInput[]> {
  if (text === null) return { value: defaultComparison.offers, isDamaged: false }
  const parts = text.split('~')
  const parsed = parts.slice(0, MAX_OFFERS).map(parseOffer)
  const valid = parsed.filter((offer) => offer !== null)
  if (valid.length < MIN_OFFERS) return { value: defaultComparison.offers, isDamaged: true }
  return {
    value: valid.map((offer) => offer.value),
    isDamaged: parts.length > MAX_OFFERS || valid.length < parsed.length || valid.some((offer) => offer.isDamaged),
  }
}

const isCurrency = (value: string): value is CurrencyCode => Object.hasOwn(EXCHANGE_RATES.unitsPerUsd, value)

function parseSettings(params: URLSearchParams): Parsed<ProjectionSettings> {
  const { settings: defaults } = defaultComparison
  let isDamaged = false
  const readNumber = (name: string, range: Range, fallback: number): number => {
    const raw = params.get(name)
    if (raw === null) return fallback
    const parsed = parseNumber(raw, range)
    if (parsed === null) isDamaged = true
    return parsed ?? fallback
  }
  const anchor = params.get('anchor') ?? defaults.anchor
  if (!isCurrency(anchor)) isDamaged = true

  const value: ProjectionSettings = {
    anchor: isCurrency(anchor) ? anchor : defaults.anchor,
    horizonYears: Math.round(readNumber('horizon', LIMITS.horizon, defaults.horizonYears)),
    portfolioReturn: readNumber('return', LIMITS.portfolioReturn, defaults.portfolioReturn),
    returnBasis: params.get('basis') === 'real' ? 'real' : 'nominal',
    fxShock: readNumber('fx', LIMITS.fxShock, defaults.fxShock),
  }
  return { value, isDamaged }
}

export function serializeComparison({ offers, settings }: ComparisonState): string {
  const parts = [
    `offers=${offers.map(serializeOffer).join('~')}`,
    `anchor=${settings.anchor}`,
    `horizon=${settings.horizonYears}`,
    `return=${settings.portfolioReturn}`,
  ]
  if (settings.returnBasis === 'real') parts.push('basis=real')
  if (settings.fxShock !== 0) parts.push(`fx=${settings.fxShock}`)
  return parts.join('&')
}

/** Never throws. Anything unreadable falls back to its default and sets `isDamaged`. */
export function parseComparison(query: string): { state: ComparisonState; isDamaged: boolean } {
  const params = new URLSearchParams(query)
  const offers = parseOffers(params.get('offers'))
  const settings = parseSettings(params)
  return {
    state: { offers: offers.value, settings: settings.value },
    isDamaged: offers.isDamaged || settings.isDamaged,
  }
}
