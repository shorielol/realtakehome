import { useCallback, useEffect, useMemo, useState } from 'react'
import { CITIES } from '../data/cities.ts'
import { moveOffer } from '../engine/create-offer.ts'
import { evaluateOffers } from '../engine/offer-evaluator.ts'
import { defaultExpenses } from '../engine/ppp-baskets.ts'
import type { HousingType, OfferInput, ProjectionSettings } from '../engine/types.ts'
import { buildVerdict } from '../engine/verdict.ts'
import { MAX_OFFERS, MIN_OFFERS, parseComparison, serializeComparison, type ComparisonState } from './url-state.ts'

/** Safari refuses more than 100 history updates in 30 seconds, and a slider drag makes far more. */
const URL_SYNC_DELAY_MS = 250

export function withHousing(offer: OfferInput, housing: HousingType): OfferInput {
  return { ...offer, housing, expenses: { ...offer.expenses, housing: defaultExpenses(offer.city, housing).housing } }
}

export function comparisonUrl(state: ComparisonState): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}?${serializeComparison(state)}`
}

export function useComparison() {
  const [initial] = useState(() => parseComparison(window.location.search))
  const [state, setState] = useState<ComparisonState>(initial.state)

  useEffect(() => {
    const timer = window.setTimeout(() => window.history.replaceState(null, '', comparisonUrl(state)), URL_SYNC_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [state])

  const setOffers = useCallback(
    (update: (offers: readonly OfferInput[]) => readonly OfferInput[]) =>
      setState((current) => ({ ...current, offers: update(current.offers) })),
    [],
  )
  const updateOffer = useCallback(
    (index: number, offer: OfferInput) => setOffers((offers) => offers.with(index, offer)),
    [setOffers],
  )
  const addOffer = useCallback(
    () =>
      setOffers((offers) => {
        const last = offers.at(-1)
        const unused = CITIES.find(({ id }) => id !== 'bengaluru' && offers.every((offer) => offer.city !== id))
        if (!last || !unused || offers.length >= MAX_OFFERS) return offers
        return [...offers, moveOffer(last, unused.id)]
      }),
    [setOffers],
  )
  const removeOffer = useCallback(
    (index: number) => setOffers((offers) => (offers.length > MIN_OFFERS ? offers.toSpliced(index, 1) : offers)),
    [setOffers],
  )
  const setHousing = useCallback(
    (housing: HousingType) => setOffers((offers) => offers.map((offer) => withHousing(offer, housing))),
    [setOffers],
  )
  const updateSettings = useCallback(
    (settings: Partial<ProjectionSettings>) =>
      setState((current) => ({ ...current, settings: { ...current.settings, ...settings } })),
    [],
  )

  const results = useMemo(() => evaluateOffers(state.offers, state.settings), [state])
  const verdict = useMemo(() => buildVerdict(state.offers, results, state.settings), [state, results])

  return {
    state,
    results,
    verdict,
    isLinkDamaged: initial.isDamaged,
    setOffers,
    updateOffer,
    addOffer,
    removeOffer,
    setHousing,
    updateSettings,
  }
}
