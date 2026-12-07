/** Offer identity. Checked for colour-blind separation on #121215. Green and red are kept for money gained and lost. */
export const OFFER_COLORS = ['#3987e5', '#c98500', '#d55181'] as const

export const CHART_COLORS = {
  gross: '#71717a',
  tax: '#ef4444',
  living: '#b04a4a',
  retirement: '#52525b',
  surplus: '#10b981',
  grid: '#27272a',
  zero: '#52525b',
  surface: '#121215',
  ink: '#fafafa',
  soft: '#a1a1aa',
} as const

export const offerColor = (index: number): string => OFFER_COLORS[index] ?? OFFER_COLORS[0]
export const OFFER_LETTERS = ['A', 'B', 'C'] as const
