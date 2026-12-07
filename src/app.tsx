import { Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { WaterfallChart } from './charts/waterfall-chart.tsx'
import { WealthChart } from './charts/wealth-chart.tsx'
import { HeaderBar } from './components/header-bar.tsx'
import { MethodologyDrawer } from './components/methodology-drawer.tsx'
import { OfferCard } from './components/offer-card.tsx'
import { PresetBar } from './components/preset-bar.tsx'
import { ProjectionControls } from './components/projection-controls.tsx'
import { Toast } from './components/toast.tsx'
import { VerdictBanner } from './components/verdict-banner.tsx'
import { YearlyTable } from './components/yearly-table.tsx'
import { getCity } from './data/cities.ts'
import { EXCHANGE_RATES } from './data/market-data.ts'
import { offerNames } from './engine/verdict.ts'
import { MAX_OFFERS, MIN_OFFERS } from './state/url-state.ts'
import { comparisonUrl, useComparison } from './state/use-comparison.ts'

const DAMAGED_LINK_MESSAGE = 'Part of this link could not be read, so defaults fill the gaps.'

export function App() {
  const comparison = useComparison()
  const { state, results, verdict, updateOffer, updateSettings } = comparison
  const { offers, settings } = state
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(comparison.isLinkDamaged ? DAMAGED_LINK_MESSAGE : null)
  const dismissToast = useCallback(() => setToast(null), [])
  const closeMethodology = useCallback(() => setIsMethodologyOpen(false), [])
  const names = offerNames(offers)

  const copyLink = async () => {
    const url = comparisonUrl(state)
    try {
      await navigator.clipboard.writeText(url)
      setToast('Link copied. It opens this exact comparison.')
    } catch {
      window.history.replaceState(null, '', url)
      setToast('Your browser blocked copying. The link is in the address bar.')
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-12 sm:px-6">
      <HeaderBar
        anchor={settings.anchor}
        onAnchorChange={(anchor) => updateSettings({ anchor })}
        onOpenMethodology={() => setIsMethodologyOpen(true)}
        onCopyLink={copyLink}
      />
      <PresetBar offers={offers} onSelect={(preset) => comparison.setOffers(() => preset.offers)} onHousingChange={comparison.setHousing} />
      <main>
        <VerdictBanner offers={offers} results={results} settings={settings} verdict={verdict} />

        <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${offers.length === MAX_OFFERS ? 'xl:grid-cols-3' : ''}`}>
          {offers.map((offer, index) => (
            <OfferCard
              key={index}
              index={index}
              offer={offer}
              result={results[index]!}
              anchor={settings.anchor}
              home={index === 0 ? null : getCity(offers[0]!.city)}
              onChange={(next) => updateOffer(index, next)}
              onRemove={offers.length > MIN_OFFERS ? () => comparison.removeOffer(index) : null}
            />
          ))}
        </div>
        {offers.length < MAX_OFFERS ? (
          <button
            type="button"
            onClick={comparison.addOffer}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-3 text-sm font-medium text-soft hover:border-zinc-500 hover:text-ink"
          >
            <Plus size={16} aria-hidden />
            Add a third offer
          </button>
        ) : null}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-xl border border-line bg-raised p-5">
            <h2 className="font-display text-lg font-semibold">Where a month's pay goes</h2>
            <p className="mb-4 text-[13px] text-soft">First year, converted to {settings.anchor} at market rates</p>
            <WaterfallChart names={names} results={results} anchor={settings.anchor} />
          </section>
          <section className="min-w-0 rounded-xl border border-line bg-raised p-5">
            <h2 className="font-display text-lg font-semibold">Net worth if you invest what is left</h2>
            <p className="mb-4 text-[13px] text-soft">Sent home to {settings.anchor}, after moving costs</p>
            <WealthChart names={names} results={results} settings={settings} leadChange={verdict.leadChange} />
          </section>
        </div>
        <section aria-label="Projection settings" className="mt-4 rounded-xl border border-line bg-raised p-5">
          <ProjectionControls settings={settings} onChange={updateSettings} />
        </section>
        <div className="mt-4">
          <YearlyTable names={names} results={results} anchor={settings.anchor} />
        </div>
      </main>
      <footer className="mt-8 text-[13px] leading-relaxed text-faint">
        Exchange rates are from {EXCHANGE_RATES.date}. City costs are estimates to edit. Nothing you enter leaves this page unless you share
        the link. This is not tax advice.
      </footer>
      <MethodologyDrawer isOpen={isMethodologyOpen} onClose={closeMethodology} />
      <Toast message={toast} onDismiss={dismissToast} />
    </div>
  )
}
