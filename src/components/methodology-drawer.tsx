import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { EXCHANGE_RATES, PPP_FACTORS } from '../data/market-data.ts'
import { INDIA, NETHERLANDS, SINGAPORE, UNITED_KINGDOM, UNITED_STATES } from '../data/tax-tables.ts'
import type { CurrencyCode } from '../engine/types.ts'
import { formatMoney } from '../lib/format.ts'
import { BracketTable } from './bracket-table.tsx'

interface SectionProps {
  title: string
  sources: readonly { label: string; href: string }[]
  children: ReactNode
}

function Section({ title, sources, children }: SectionProps) {
  return (
    <section className="space-y-3 border-t border-line pt-5 text-sm leading-relaxed text-zinc-300">
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {children}
      {sources.length > 0 ? (
        <p className="text-[13px] text-soft">
          Source:{' '}
          {sources.map(({ label, href }, index) => (
            <span key={href}>
              {index > 0 ? ', ' : ''}
              <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
                {label}
              </a>
            </span>
          ))}
        </p>
      ) : null}
    </section>
  )
}

const Formula = ({ children }: { children: ReactNode }) => (
  <p className="numeric overflow-x-auto rounded-md bg-field px-3 py-2 text-[13px] text-ink">{children}</p>
)

function IndiaSection() {
  return (
    <Section title="India, FY 2026-27" sources={[{ label: 'Budget 2026 memorandum', href: INDIA.source }]}>
      <p>
        The new regime takes off a {formatMoney(INDIA.newRegime.standardDeduction, 'INR')} standard deduction, then applies the slabs. If
        taxable income is {formatMoney(INDIA.newRegime.rebateIncomeLimit, 'INR')} or less, the rebate clears the bill, so a salary of
        ₹12,75,000 pays nothing. Just above that line, tax before cess is capped at the income over ₹12,00,000. The rebate was section 87A
        and is section 156 of the Income-tax Act, 2025.
      </p>
      <BracketTable caption="New regime" brackets={INDIA.newRegime.brackets} currency="INR" />
      <BracketTable caption="Old regime" brackets={INDIA.oldRegime.brackets} currency="INR" />
      <p>
        Surcharge is 10% above ₹50 lakh, 15% above ₹1 crore and 25% above ₹2 crore, with marginal relief at each step. The old regime adds
        37% above ₹5 crore. Cess is 4% of tax plus surcharge. EPF is 12% of basic pay, with basic set at half of pay. Professional tax, at
        most ₹2,500 a year, is left out.
      </p>
    </Section>
  )
}

function NetherlandsSection() {
  const { 2026: first, 2027: second } = NETHERLANDS.years
  const euros = (amount: number) => formatMoney(amount, 'EUR')
  return (
    <Section
      title="Netherlands, 2026 and 2027"
      sources={[
        { label: 'Belastingdienst rates and credits', href: NETHERLANDS.source },
        { label: 'expat scheme', href: NETHERLANDS.rulingSource },
      ]}
    >
      <BracketTable caption="Box 1 in 2026, including national insurance" brackets={first.brackets} currency="EUR" />
      <BracketTable caption="Box 1 in 2027" brackets={second.brackets} currency="EUR" />
      <p>
        Two credits then reduce the tax. In 2026 the general credit starts at {euros(first.generalCredit.max)} and shrinks by 6.398% of
        income above {euros(first.generalCredit.phaseOutFrom)}. The labour credit peaks at €5,685 and shrinks by 6.51% of income above
        €45,592.
      </p>
      <p>
        The expat ruling makes up to 30% of pay tax-free in 2026 and 27% from 2027, for at most five years. Taxable pay may not fall below a
        floor, so the allowance is the smaller of two amounts:
      </p>
      <Formula>allowance = min(rate × min(pay, cap), pay − floor)</Formula>
      <p>
        In 2026 the floor is {euros(first.ruling.salaryFloor)}, or {euros(first.ruling.salaryFloorMastersUnder30)} for people under 30 with a
        master's degree, and the cap is {euros(first.ruling.salaryCap)}. The full 30% therefore needs a salary of about €68,590. At €58,000 it
        is worth 17.2%.
      </p>
      <p>
        The 2027 floors here, {euros(second.ruling.salaryFloor)} and {euros(second.ruling.salaryFloorMastersUnder30)}, are estimates. The law
        fixes €50,436 and €38,338 in 2024 prices, and the indexed amounts were not published when this was written, so they are scaled by the
        rise in the old floor from 2024 to 2026. From 2028 all Dutch amounts grow with the inflation rate you set. Pension contributions are
        left out because they depend on the employer.
      </p>
    </Section>
  )
}

function UnitedKingdomSection() {
  return (
    <Section title="United Kingdom, 2026-27" sources={[{ label: 'GOV.UK', href: UNITED_KINGDOM.source }]}>
      <p>
        The {formatMoney(UNITED_KINGDOM.personalAllowance, 'GBP')} personal allowance loses £1 for every £2 earned above £100,000 and is gone at
        £125,140. That band is taxed at 62% once National Insurance is counted.
      </p>
      <BracketTable caption="Income tax, on income after the allowance" brackets={UNITED_KINGDOM.brackets} currency="GBP" />
      <BracketTable caption="Employee National Insurance, on salary" brackets={UNITED_KINGDOM.nationalInsurance} currency="GBP" />
      <p>Thresholds stay frozen in later years. Scottish rates, student loans and workplace pensions are left out.</p>
    </Section>
  )
}

function SingaporeSection() {
  return (
    <Section
      title="Singapore, YA 2026"
      sources={[
        { label: 'IRAS', href: SINGAPORE.source },
        { label: 'CPF Board', href: SINGAPORE.cpfSource },
      ]}
    >
      <BracketTable caption="Resident rates, after S$1,000 earned income relief" brackets={SINGAPORE.brackets} currency="SGD" />
      <p>
        Citizens and permanent residents pay 20% of wages into CPF, up to S$8,000 of salary a month and S$102,000 a year with bonuses. It is
        deductible. The rate is for members aged 55 or under, from their third year of residence. Employment Pass holders pay none.
      </p>
    </Section>
  )
}

function UnitedStatesSection() {
  const { california, federal, newYork, newYorkCity, socialSecurity } = UNITED_STATES
  return (
    <Section
      title="United States, 2026"
      sources={[
        { label: 'IRS brackets', href: UNITED_STATES.source },
        { label: 'IRS payroll tax', href: UNITED_STATES.payrollSource },
        { label: 'New York IT-2105-I', href: newYork.source },
        { label: 'California FTB', href: california.source },
      ]}
    >
      <p>
        All figures are for a single resident filer taking the standard deduction: {formatMoney(federal.standardDeduction, 'USD')} federal,{' '}
        {formatMoney(newYork.standardDeduction, 'USD')} in New York and {formatMoney(california.standardDeduction, 'USD')} in California.
      </p>
      <BracketTable caption="Federal" brackets={federal.brackets} currency="USD" />
      <BracketTable caption="New York State" brackets={newYork.brackets} currency="USD" />
      <BracketTable caption="New York City" brackets={newYorkCity.brackets} currency="USD" />
      <BracketTable caption="California" brackets={california.brackets} currency="USD" />
      <p>
        Social Security is 6.2% up to {formatMoney(socialSecurity.wageCap, 'USD')}. Medicare is 1.45%, plus 0.9% above $200,000. New York
        claws back its lower brackets above $107,650, and the engine follows the state's own worksheets for that. New York Paid Family Leave,
        the city school tax credit, California SDI at 1.3% and the $158 exemption credit are included. Federal and Californian thresholds
        grow with inflation in later years, as the law requires, and New York's do not. Washington's payroll premiums are left out.
      </p>
    </Section>
  )
}

function ComparisonSection() {
  const currencies = Object.keys(EXCHANGE_RATES.unitsPerUsd) as CurrencyCode[]
  return (
    <>
      <Section
        title="What pay buys"
        sources={[
          { label: `World Bank household consumption PPP, ${PPP_FACTORS.year}`, href: PPP_FACTORS.source },
          { label: `ECB reference rates, ${EXCHANGE_RATES.date}`, href: EXCHANGE_RATES.source },
        ]}
      >
        <p>
          A market exchange rate tells you what your savings are worth when you send them home. It says little about what your salary buys
          where you live, so the lifestyle index uses purchasing power:
        </p>
        <Formula>city rate = √(national PPP ratio × city basket ratio)</Formula>
        <Formula>index = 100 × take-home × city rate ÷ first offer's take-home</Formula>
        <p>
          National PPP averages a whole country and misses city rents. The basket sees rents but is an estimate. The geometric mean gives
          them equal weight. It uses each city's standard basket, so moving your own sliders changes your surplus and leaves the index alone.
        </p>
        <table className="w-full text-[13px]">
          <thead className="text-soft">
            <tr>
              <th scope="col" className="text-left font-normal">
                Per US dollar
              </th>
              <th scope="col" className="text-right font-normal">
                Market
              </th>
              <th scope="col" className="text-right font-normal">
                PPP
              </th>
            </tr>
          </thead>
          <tbody className="numeric">
            {currencies.map((currency) => (
              <tr key={currency} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">
                  {currency}
                </th>
                <td className="text-right">{EXCHANGE_RATES.unitsPerUsd[currency].toFixed(3)}</td>
                <td className="text-right">{PPP_FACTORS.perUsd[currency].toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          City baskets are rounded estimates for one adult, set against 2026 rent listings and cost-of-living surveys. Listings for the same
          city disagree by a third or more. Replace them with your own numbers before you decide anything.
        </p>
      </Section>
      <Section title="Wealth over time" sources={[]}>
        <Formula>wealth next month = wealth × (1 + r) + surplus ÷ 12</Formula>
        <p>
          Every year pay grows, costs inflate and the full tax calculation runs again, so a raise that crosses a slab or a ruling that expires
          shows up in that year's surplus. The monthly rate r compounds to the annual return you set. Choosing "above inflation" adds each
          city's own inflation to it. A shortfall is carried at the same rate, and moving costs come off on day one.
        </p>
        <p>
          The currency slider moves every foreign currency against the one you show totals in. The change builds evenly and lands in full in
          the final year. Savings earn the same return in every country, which is a simplification: high-inflation currencies usually pay more
          and lose value. Tax on investment gains, such as Dutch box 3, is left out, and so is money locked in EPF or CPF.
        </p>
      </Section>
    </>
  )
}

interface MethodologyDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export function MethodologyDrawer({ isOpen, onClose }: MethodologyDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog
      ref={ref}
      aria-labelledby="methodology-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className="drawer border-l border-line bg-raised text-ink"
    >
      <div className="space-y-6 px-5 pb-10 sm:px-8">
        <div className="sticky top-0 -mx-5 flex items-center justify-between bg-raised px-5 py-4 sm:-mx-8 sm:px-8">
          <h2 id="methodology-title" className="font-display text-2xl font-bold">
            Tax & PPP methodology
          </h2>
          <button type="button" onClick={onClose} aria-label="Close methodology" className="rounded p-2 text-soft hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-zinc-300">
          Every tax here is worked out slab by slab from the tables below, which are the same tables the calculator reads. They were checked
          in December 2026 against the documents linked under each country. This is a planning tool for employees with ordinary salaries, and it is not tax advice.
        </p>
        <ComparisonSection />
        <IndiaSection />
        <NetherlandsSection />
        <UnitedKingdomSection />
        <SingaporeSection />
        <UnitedStatesSection />
      </div>
    </dialog>
  )
}
