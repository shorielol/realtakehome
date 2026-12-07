import { expect, test, type Page } from '@playwright/test'

const headline = (page: Page) => page.getByTestId('headline')
const stub = (page: Page, offer: number) => page.getByTestId('stub').nth(offer)

let problems: string[] = []
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text())
  })
})
test.afterEach(() => expect(problems).toEqual([]))

test('opens on a worked comparison', async ({ page }) => {
  await page.goto('')
  await expect(headline(page)).toHaveText('Bengaluru leaves you ₹15,744 more a month than Amsterdam.')
  await expect(stub(page, 1)).toContainText('€662')
  await expect(page.getByText('cuts the 30% allowance to 17.2% of pay')).toBeVisible()
})

test('every preset loads in one click', async ({ page }) => {
  await page.goto('')
  for (const [preset, cities] of [
    ['Pune vs Mumbai', ['pune', 'mumbai']],
    ['Delhi NCR vs London', ['delhi-ncr', 'london']],
    ['Bengaluru vs Singapore', ['bengaluru', 'singapore']],
  ] as const) {
    await page.getByRole('button', { name: preset }).click()
    await expect(page.getByRole('button', { name: preset })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByLabel('City for offer A')).toHaveValue(cities[0])
    await expect(page.getByLabel('City for offer B')).toHaveValue(cities[1])
  }
})

test('sharing a flat flips the winner and marks the crossover', async ({ page }) => {
  await page.goto('')
  await expect(page.getByTestId('crossover')).toHaveCount(0)
  await page.getByRole('group', { name: 'Housing everywhere' }).getByRole('button', { name: 'Shared or suburb' }).click()
  await expect(headline(page)).toHaveText(/^Amsterdam leaves you/)
  await expect(page.getByTestId('crossover')).toContainText('Amsterdam overtakes, year 0.5')
})

test('typed pay updates the result, including Indian shorthand', async ({ page }) => {
  await page.goto('')
  const pay = page.getByRole('region', { name: 'Offer A, Bengaluru' }).getByLabel('Gross pay a year')
  await pay.fill('12.75 LPA')
  await expect(page.getByText('clears the whole tax bill')).toBeVisible()
  await pay.blur()
  await expect(pay).toHaveValue('12,75,000')
  await pay.fill('lots')
  await expect(pay).toHaveAttribute('aria-invalid', 'true')
  await pay.blur()
  await expect(pay).toHaveValue('12,75,000')
})

test('sliders update live from the keyboard', async ({ page }) => {
  await page.goto('')
  const before = await stub(page, 1).textContent()
  const rent = page.getByRole('region', { name: 'Offer B, Amsterdam' }).getByRole('slider', { name: 'Rent' })
  await rent.focus()
  await rent.press('ArrowLeft')
  await expect(stub(page, 1)).toContainText('€672')
  expect(before).toContain('€662')
})

test('the copied link reopens the same comparison', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('')
  await page.getByRole('button', { name: 'Delhi NCR vs London' }).click()
  await page.getByRole('button', { name: 'Add a third offer' }).click()
  await page.getByLabel('Show totals in').selectOption('GBP')
  await page.getByRole('slider', { name: 'Years' }).fill('8')
  await page.getByRole('slider', { name: 'Foreign currency' }).fill('-12')
  await page.getByRole('button', { name: /Copy .*link/ }).click()
  await expect(page.getByRole('status')).toContainText('Link copied')

  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('horizon=8')
  const expected = await page.getByRole('region', { name: 'Verdict' }).innerText()
  const reopened = await context.newPage()
  await reopened.goto(link)
  expect(await reopened.getByRole('region', { name: 'Verdict' }).innerText()).toBe(expected)
})

test('the address bar follows the state', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'Pune vs Mumbai' }).click()
  await expect(page).toHaveURL(/offers=pune_p1200000~mumbai_p1650000/)
  await page.reload()
  await expect(page.getByLabel('City for offer A')).toHaveValue('pune')
})

test('a damaged link falls back and says so', async ({ page }) => {
  await page.goto('?offers=atlantis_p1~pune_pxx&horizon=abc')
  await expect(page.getByRole('status')).toContainText('could not be read')
  await expect(headline(page)).toHaveText(/Bengaluru leaves you/)
})

test('a third offer can be added, moved and removed', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'Add a third offer' }).click()
  await page.getByLabel('City for offer C').selectOption('new-york')
  await expect(page.getByRole('region', { name: 'Offer C, New York City' })).toContainText('New York State income tax')
  await page.getByRole('button', { name: 'Remove offer C' }).click()
  await expect(page.getByTestId('stub')).toHaveCount(2)
})

test('tax switches change the payslip', async ({ page }) => {
  await page.goto('')
  const amsterdam = page.getByRole('region', { name: 'Offer B, Amsterdam' })
  await amsterdam.getByRole('switch', { name: /Under 30/ }).click()
  await expect(amsterdam).toContainText('Full 30% expat allowance applies')
  await amsterdam.getByRole('switch', { name: /Expat ruling/ }).click()
  await expect(amsterdam).not.toContainText('allowance')
})

test('the methodology drawer opens, shows the tables and closes with Escape', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: /methodology/i }).click()
  const drawer = page.getByRole('dialog', { name: 'Tax & PPP methodology' })
  await expect(drawer).toContainText('€38,883 to €78,426')
  await expect(drawer).toContainText('37.56%')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
})

test('hovering the wealth chart shows the values', async ({ page }) => {
  await page.goto('')
  await page.getByRole('img', { name: /Net worth after 5 years/ }).hover()
  await expect(page.getByText(/^Year \d, month \d+$/)).toBeVisible()
})

for (const width of [360, 768, 1024, 1920]) {
  test(`nothing overflows sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('?offers=mumbai_p90000000_b5000000~new-york_p900000~singapore_p900000_c1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
}
