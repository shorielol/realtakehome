import { getCity } from '../data/cities.ts'
import { formatMoney } from '../lib/format.ts'
import { grossToMatch, grossToMatchLifestyle, type OfferResult } from './offer-evaluator.ts'
import type { OfferInput, ProjectionSettings } from './types.ts'
import { findCrossover } from './wealth-projector.ts'

export interface SalaryMatch {
  offerIndex: number
  /** Gross pay that equals the cash winner's monthly surplus. Null if the offer is the winner or no salary does it. */
  grossForCash: number | null
  /** Gross pay that equals the lifestyle winner's purchasing power. */
  grossForLifestyle: number | null
}

export interface LeadChange {
  year: number
  overtakerIndex: number
  overtakenIndex: number
}

export interface Verdict {
  headline: string
  details: readonly string[]
  /** Index of the leading offer on each measure, or null when the top two are level. */
  winners: { cash: number | null; lifestyle: number | null; wealth: number | null }
  matches: readonly SalaryMatch[]
  leadChange: LeadChange | null
}

const LEVEL_TOLERANCE = 0.001
const OFFER_LETTERS = ['A', 'B', 'C']

export function offerNames(offers: readonly OfferInput[]): readonly string[] {
  return offers.map((offer, index) => {
    const { name } = getCity(offer.city)
    const isShared = offers.some((other, otherIndex) => otherIndex !== index && other.city === offer.city)
    return isShared ? `Offer ${OFFER_LETTERS[index]} (${name})` : name
  })
}

/** Offer indexes from best to worst. */
const rank = (values: readonly number[]): readonly number[] =>
  values.map((_, index) => index).toSorted((a, b) => values[b]! - values[a]!)

function winnerOf(values: readonly number[]): number | null {
  const [first, second] = rank(values)
  if (first === undefined || second === undefined) return null
  const gap = values[first]! - values[second]!
  const scale = Math.max(Math.abs(values[first]!), Math.abs(values[second]!))
  return gap <= scale * LEVEL_TOLERANCE ? null : first
}

function findLeadChange(results: readonly OfferResult[]): LeadChange | null {
  const [first, second] = rank(results.map((result) => result.finalWealthAnchor))
  if (first === undefined || second === undefined) return null
  const crossover = findCrossover(
    results[first]!.projection.monthlyWealthAnchor,
    results[second]!.projection.monthlyWealthAnchor,
  )
  return crossover?.overtaker === 'first'
    ? { year: crossover.year, overtakerIndex: first, overtakenIndex: second }
    : null
}

function cashHeadline(
  names: readonly string[],
  surpluses: readonly number[],
  winner: number | null,
  { anchor }: ProjectionSettings,
): string {
  if (winner === null) return 'The leading offers leave you the same cash each month.'
  const [first, second] = rank(surpluses)
  const gap = formatMoney(surpluses[first!]! - surpluses[second!]!, anchor)
  if (surpluses[first!]! < 0) return `No offer covers its living costs. ${names[first!]} falls short by the least.`
  return `${names[first!]} leaves you ${gap} more a month than ${names[second!]}.`
}

function lifestyleDetails(names: readonly string[], results: readonly OfferResult[]): readonly string[] {
  return results.slice(1).map((result, offset) => {
    const difference = Math.round(result.lifestyleIndex - 100)
    const name = names[offset + 1]
    if (difference === 0) return `Take-home pay in ${name} buys about as much as in ${names[0]}.`
    return `Take-home pay in ${name} buys ${Math.abs(difference)}% ${difference > 0 ? 'more' : 'less'} than in ${names[0]}.`
  })
}

function wealthDetail(
  names: readonly string[],
  wealth: readonly number[],
  winner: number | null,
  leadChange: LeadChange | null,
  { anchor, horizonYears }: ProjectionSettings,
): string {
  const span = horizonYears === 1 ? '1 year' : `${horizonYears} years`
  if (winner === null) return `After ${span} the leading offers are level on wealth.`
  const [first, second] = rank(wealth)
  const gap = formatMoney(wealth[first!]! - wealth[second!]!, anchor)
  const overtakes = leadChange ? `, having overtaken it in year ${Math.ceil(leadChange.year)}` : ''
  return `After ${span} ${names[first!]} is ${gap} ahead of ${names[second!]}${overtakes}.`
}

export function buildVerdict(
  offers: readonly OfferInput[],
  results: readonly OfferResult[],
  settings: ProjectionSettings,
): Verdict {
  const names = offerNames(offers)
  const surpluses = results.map((result) => result.monthlySurplusAnchor)
  const wealth = results.map((result) => result.finalWealthAnchor)
  const winners = {
    cash: winnerOf(surpluses),
    lifestyle: winnerOf(results.map((result) => result.lifestyleIndex)),
    wealth: winnerOf(wealth),
  }
  const leadChange = findLeadChange(results)

  const matches = offers
    .map((offer, offerIndex): SalaryMatch => {
      const { cash, lifestyle } = winners
      return {
        offerIndex,
        grossForCash:
          cash === null || cash === offerIndex ? null : grossToMatch(offer, settings.anchor, surpluses[cash]!),
        grossForLifestyle:
          lifestyle === null || lifestyle === offerIndex
            ? null
            : grossToMatchLifestyle(offer, offers[lifestyle]!, results[lifestyle]!.monthlyNet),
      }
    })
    .filter((match) => match.grossForCash !== null || match.grossForLifestyle !== null)

  return {
    headline: cashHeadline(names, surpluses, winners.cash, settings),
    details: [
      ...lifestyleDetails(names, results),
      wealthDetail(names, wealth, winners.wealth, leadChange, settings),
    ],
    winners,
    matches,
    leadChange,
  }
}
