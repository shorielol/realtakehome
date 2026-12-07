/**
 * Every statutory number the engine uses, with the document it came from.
 * Checked on 7 and 8 December 2026. The methodology drawer renders from this file.
 */

export interface Bracket {
  /** Income up to this amount is taxed at `rate`. The last bracket ends at Infinity. */
  upTo: number
  rate: number
}

export const INDIA = {
  source: 'https://www.indiabudget.gov.in/doc/memo.pdf',
  newRegime: {
    standardDeduction: 75_000,
    brackets: [
      { upTo: 400_000, rate: 0 },
      { upTo: 800_000, rate: 0.05 },
      { upTo: 1_200_000, rate: 0.1 },
      { upTo: 1_600_000, rate: 0.15 },
      { upTo: 2_000_000, rate: 0.2 },
      { upTo: 2_400_000, rate: 0.25 },
      { upTo: Infinity, rate: 0.3 },
    ],
    rebateIncomeLimit: 1_200_000,
    rebateMarginalRelief: true,
    surcharge: [
      { above: 5_000_000, rate: 0.1 },
      { above: 10_000_000, rate: 0.15 },
      { above: 20_000_000, rate: 0.25 },
    ],
  },
  oldRegime: {
    standardDeduction: 50_000,
    brackets: [
      { upTo: 250_000, rate: 0 },
      { upTo: 500_000, rate: 0.05 },
      { upTo: 1_000_000, rate: 0.2 },
      { upTo: Infinity, rate: 0.3 },
    ],
    rebateIncomeLimit: 500_000,
    rebateMarginalRelief: false,
    surcharge: [
      { above: 5_000_000, rate: 0.1 },
      { above: 10_000_000, rate: 0.15 },
      { above: 20_000_000, rate: 0.25 },
      { above: 50_000_000, rate: 0.37 },
    ],
  },
  cessRate: 0.04,
  epfRate: 0.12,
  epfBasicShare: 0.5,
} as const

export interface DutchYearTable {
  brackets: readonly Bracket[]
  generalCredit: { max: number; phaseOutFrom: number; phaseOutRate: number }
  /** Each segment is `base + rate * (income - from)`, as the Belastingdienst prints it. */
  labourCredit: readonly { from: number; base: number; rate: number }[]
  labourCreditEnds: number
  ruling: { rate: number; salaryFloor: number; salaryFloorMastersUnder30: number; salaryCap: number }
}

/** Growth of the expat salary floor from 2024 to 2026, used to restate the 2027 floors. */
const FLOOR_INDEXATION_2024_TO_2026 = 48_013 / 46_107

export const NETHERLANDS: {
  source: string
  rulingSource: string
  rulingMaxYears: number
  years: Record<2026 | 2027, DutchYearTable>
} = {
  source:
    'https://www.belastingdienst.nl/wps/wcm/connect/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen',
  rulingSource:
    'https://www.belastingdienst.nl/wps/wcm/connect/en/individuals/content/coming-to-work-in-the-netherlands-30-percent-facility',
  rulingMaxYears: 5,
  years: {
    2026: {
      brackets: [
        { upTo: 38_883, rate: 0.3575 },
        { upTo: 78_426, rate: 0.3756 },
        { upTo: Infinity, rate: 0.495 },
      ],
      generalCredit: { max: 3_115, phaseOutFrom: 29_736, phaseOutRate: 0.06398 },
      labourCredit: [
        { from: 0, base: 0, rate: 0.08324 },
        { from: 11_965, base: 996, rate: 0.31009 },
        { from: 25_845, base: 5_300, rate: 0.0195 },
        { from: 45_592, base: 5_685, rate: -0.0651 },
      ],
      labourCreditEnds: 132_920,
      ruling: { rate: 0.3, salaryFloor: 48_013, salaryFloorMastersUnder30: 36_497, salaryCap: 262_000 },
    },
    2027: {
      brackets: [
        { upTo: 39_337, rate: 0.3584 },
        { upTo: 80_819, rate: 0.3802 },
        { upTo: Infinity, rate: 0.495 },
      ],
      generalCredit: { max: 3_164, phaseOutFrom: 30_910, phaseOutRate: 0.0634 },
      labourCredit: [
        { from: 0, base: 0, rate: 0.08273 },
        { from: 12_438, base: 1_029, rate: 0.30297 },
        { from: 26_865, base: 5_400, rate: 0.01869 },
        { from: 47_784, base: 5_791, rate: -0.0651 },
      ],
      labourCreditEnds: 136_740,
      // The law sets 50,436 and 38,338 in 2024 prices. The indexed 2027 amounts were not yet published.
      ruling: {
        rate: 0.27,
        salaryFloor: Math.round(50_436 * FLOOR_INDEXATION_2024_TO_2026),
        salaryFloorMastersUnder30: Math.round(38_338 * FLOOR_INDEXATION_2024_TO_2026),
        salaryCap: 273_000,
      },
    },
  },
}

export const UNITED_KINGDOM = {
  source: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  personalAllowance: 12_570,
  allowanceTaperFrom: 100_000,
  /** Applied to income after the personal allowance, so 37,700 is 50,270 of salary. */
  brackets: [
    { upTo: 37_700, rate: 0.2 },
    { upTo: 125_140, rate: 0.4 },
    { upTo: Infinity, rate: 0.45 },
  ],
  nationalInsurance: [
    { upTo: 12_570, rate: 0 },
    { upTo: 50_270, rate: 0.08 },
    { upTo: Infinity, rate: 0.02 },
  ],
} as const

export const SINGAPORE = {
  source:
    'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates',
  cpfSource: 'https://www.cpf.gov.sg/employer/employer-obligations/how-much-cpf-contributions-to-pay',
  earnedIncomeRelief: 1_000,
  brackets: [
    { upTo: 20_000, rate: 0 },
    { upTo: 30_000, rate: 0.02 },
    { upTo: 40_000, rate: 0.035 },
    { upTo: 80_000, rate: 0.07 },
    { upTo: 120_000, rate: 0.115 },
    { upTo: 160_000, rate: 0.15 },
    { upTo: 200_000, rate: 0.18 },
    { upTo: 240_000, rate: 0.19 },
    { upTo: 280_000, rate: 0.195 },
    { upTo: 320_000, rate: 0.2 },
    { upTo: 500_000, rate: 0.22 },
    { upTo: 1_000_000, rate: 0.23 },
    { upTo: Infinity, rate: 0.24 },
  ],
  cpfEmployeeRate: 0.2,
  cpfMonthlyWageCeiling: 8_000,
  cpfAnnualWageCeiling: 102_000,
} as const

export const UNITED_STATES = {
  source:
    'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill',
  payrollSource: 'https://www.irs.gov/taxtopics/tc751',
  federal: {
    standardDeduction: 16_100,
    brackets: [
      { upTo: 12_400, rate: 0.1 },
      { upTo: 50_400, rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  },
  socialSecurity: { rate: 0.062, wageCap: 184_500 },
  medicare: { rate: 0.0145, additionalRate: 0.009, additionalFrom: 200_000 },
  newYork: {
    source: 'https://www.tax.ny.gov/pdf/current_forms/it/it2105i.pdf',
    standardDeduction: 8_000,
    brackets: [
      { upTo: 8_500, rate: 0.039 },
      { upTo: 11_700, rate: 0.044 },
      { upTo: 13_900, rate: 0.0515 },
      { upTo: 80_650, rate: 0.054 },
      { upTo: 215_400, rate: 0.059 },
      { upTo: 1_077_550, rate: 0.0685 },
      { upTo: 5_000_000, rate: 0.0965 },
      { upTo: 25_000_000, rate: 0.103 },
      { upTo: Infinity, rate: 0.109 },
    ],
    /** Claws back the benefit of the lower brackets. IT-2105-I worksheets 7 to 11. */
    recapture: {
      phaseInWidth: 50_000,
      flatRate: 0.059,
      flatFrom: 107_650,
      steps: [
        { above: 215_400, base: 567, increment: 2_047 },
        { above: 1_077_550, base: 2_614, increment: 30_172 },
        { above: 5_000_000, base: 32_786, increment: 32_500 },
      ],
      topFlatRate: 0.109,
      topFlatFrom: 25_000_000,
    },
    paidFamilyLeave: { rate: 0.00432, cap: 411.91 },
  },
  newYorkCity: {
    brackets: [
      { upTo: 12_000, rate: 0.03078 },
      { upTo: 25_000, rate: 0.03762 },
      { upTo: 50_000, rate: 0.03819 },
      { upTo: Infinity, rate: 0.03876 },
    ],
    schoolCredit: {
      fixed: 63,
      fixedIncomeLimit: 250_000,
      rateReduction: [
        { upTo: 12_000, rate: 0.00171 },
        { upTo: Infinity, rate: 0.00228 },
      ],
      rateReductionIncomeLimit: 500_000,
    },
  },
  california: {
    source: 'https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2026/10.html',
    standardDeduction: 5_900,
    exemptionCredit: 158,
    brackets: [
      { upTo: 11_456, rate: 0.01 },
      { upTo: 27_157, rate: 0.02 },
      { upTo: 42_861, rate: 0.04 },
      { upTo: 59_498, rate: 0.06 },
      { upTo: 75_197, rate: 0.08 },
      { upTo: 384_109, rate: 0.093 },
      { upTo: 460_927, rate: 0.103 },
      { upTo: 768_213, rate: 0.113 },
      { upTo: Infinity, rate: 0.123 },
    ],
    behaviouralHealth: { rate: 0.01, from: 1_000_000 },
    disabilityInsuranceRate: 0.013,
  },
} as const
