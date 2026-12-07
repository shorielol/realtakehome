export type CurrencyCode = 'INR' | 'EUR' | 'GBP' | 'USD' | 'SGD'
export type Jurisdiction = 'india' | 'netherlands' | 'united-kingdom' | 'singapore' | 'united-states'

export type CityId =
  | 'bengaluru'
  | 'mumbai'
  | 'pune'
  | 'delhi-ncr'
  | 'amsterdam'
  | 'rotterdam'
  | 'london'
  | 'singapore'
  | 'new-york'
  | 'san-francisco'

export type IndiaRegime = 'new' | 'old'
export type SingaporeStatus = 'employment-pass' | 'citizen-or-pr'
export type UsState = 'new-york-city' | 'california' | 'no-income-tax'
export type DutchStartYear = 2026 | 2027
export type HousingType = 'city-centre' | 'shared'

/** Every jurisdiction's switches in one flat record. Each tax engine reads only its own. */
export interface TaxOptions {
  indiaRegime: IndiaRegime
  indiaOldRegimeDeductions: number
  indiaEpf: boolean
  dutchExpatRuling: boolean
  dutchMastersUnder30: boolean
  /** Age in the first year. The reduced salary floor ends at 30. */
  dutchAge: number
  dutchStartYear: DutchStartYear
  singaporeStatus: SingaporeStatus
  usState: UsState
}

export interface MonthlyExpenses {
  housing: number
  food: number
  transitUtilities: number
  healthLifestyle: number
}

export interface OfferInput {
  city: CityId
  /** Fixed annual gross pay, in the city's currency. */
  baseSalary: number
  /** Annual bonus and vested equity, taxed as employment income. */
  bonus: number
  includeBonus: boolean
  housing: HousingType
  expenses: MonthlyExpenses
  /** One-off cost of taking the offer, paid before the first salary. */
  relocationCost: number
  /** Percentages, so 8 means 8%. */
  salaryGrowth: number
  inflation: number
  tax: TaxOptions
}

export interface TaxInput {
  baseSalary: number
  bonus: number
  options: TaxOptions
  /** 1 for the first year of the offer. */
  year: number
  /** Percentage, used to index thresholds that the law itself indexes. */
  inflation: number
}

export type TaxLineKind = 'income-tax' | 'social-security' | 'retirement'

export interface TaxLine {
  label: string
  amount: number
  kind: TaxLineKind
}

export interface TaxBreakdown {
  gross: number
  taxableIncome: number
  /** Pay received free of tax, such as the Dutch expat allowance. */
  taxFreeAllowance: number
  lines: readonly TaxLine[]
  incomeTax: number
  socialSecurity: number
  /** The employee's own EPF or CPF. Still theirs, but locked, so it is neither tax nor take-home. */
  retirement: number
  totalTax: number
  netTakeHome: number
  effectiveRate: number
  notes: readonly string[]
}

export interface CityBasket {
  id: CityId
  name: string
  jurisdiction: Jurisdiction
  currency: CurrencyCode
  /** Standard monthly basket for one adult, in local currency. */
  rent: Readonly<Record<HousingType, number>>
  food: number
  transitUtilities: number
  healthLifestyle: number
}

export interface ProjectionSettings {
  anchor: CurrencyCode
  horizonYears: number
  /** Annual portfolio return, as a percentage. */
  portfolioReturn: number
  returnBasis: 'nominal' | 'real'
  /** Percentage change in every foreign currency against the anchor by the final year. */
  fxShock: number
}

export interface YearlyProjection {
  year: number
  gross: number
  tax: number
  net: number
  livingCosts: number
  surplus: number
  /** Net worth at year end, in the offer's currency. */
  wealthLocal: number
  /** The same, remitted to the anchor currency at that year's shocked rate. */
  wealthAnchor: number
  /** Running total of the employee's own EPF or CPF, without growth. */
  lockedRetirement: number
  notes: readonly string[]
}
