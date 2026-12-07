# RealTakeHome

Compare job offers in different cities by what is left after tax, rent and everything else.

You enter two or three offers. Each one becomes a payslip: gross pay, every tax line, living costs, and the part you keep. Below that, the app projects what you would have saved after one to ten years if you invested the rest and sent it home.

**[Try it in your browser](https://shorielol.github.io/realtakehome/)**

![Bengaluru at ₹18 lakh compared with Amsterdam at €58,000](docs/comparison.png)

## What it found

The bigger salary does not settle it. With the starting numbers, all four built-in comparisons turn on whether you rent your own flat in the centre or share one.

| Offer A | Offer B | Own flat, more cash left each month | Shared flat, more cash left each month |
|---|---|---|---|
| Bengaluru, ₹18 lakh | Amsterdam, €58,000 | Bengaluru by ₹15,744 | Amsterdam by ₹83,082 |
| Pune, ₹12 lakh | Mumbai, ₹16.5 lakh | Pune by ₹5,575 | Mumbai by ₹11,425 |
| Delhi NCR, ₹22 lakh | London, £55,000 | Delhi NCR by ₹86,640 | London by ₹39,837 |
| Bengaluru, ₹28 lakh | Singapore, S$84,000 | Bengaluru by ₹49,799 | Singapore by ₹88,783 |

The city costs behind this table are estimates, so check them against a real listing before you lean on it.

The Dutch 30% ruling is worth less than its name at this level. It can't push your taxable pay below €48,013, so at €58,000 it shelters 17.2% of your salary. You need about €68,590 to get the full 30%, and the rate falls to 27% in 2027.

## Run it

```
git clone https://github.com/shorielol/realtakehome.git
cd realtakehome
npm install
npm run dev
```

There is no server and no API key. The whole comparison is stored in the link, so "Copy shareable link" gives someone else exactly what you see.

## What it covers

Tax is worked out slab by slab for a single employee.

- India, FY 2026-27: new and old regimes, the ₹12 lakh rebate with marginal relief, surcharge relief, cess, optional EPF
- Netherlands, 2026 and 2027: box 1, both tax credits, and the expat ruling with its salary floors, its cap, the step down to 27% and the five-year limit
- United Kingdom, 2026-27: income tax with the allowance taper above £100,000, and National Insurance
- Singapore, YA 2026: resident rates, with CPF for citizens and PRs
- United States, 2026: federal tax, Social Security and Medicare, plus New York State and City, California, or a state without income tax

Purchasing power is the geometric mean of two ratios: the World Bank's PPP factor for household consumption, and the cost of the same basket in each city. The projection reruns the full tax calculation every year, so a raise that crosses a slab shows up in that year's savings.

The "Tax & PPP methodology" button in the app lists every bracket, formula and source. It reads the same tables as the calculator, in [src/data/tax-tables.ts](src/data/tax-tables.ts).

## Limits

- City costs are rounded estimates for one adult. Every one has a slider.
- Exchange rates are fixed at the European Central Bank's 7 December 2026 rates.
- The 2027 salary floors for the Dutch ruling are an estimate, because the indexed amounts weren't out yet.
- Savings earn the same return in every country, and tax on investment gains is left out.
- Employer pensions, health plans, student loans, spouses and children are left out too.

It is a planning tool and not tax advice.

## Tests

```
npm test
npm run e2e
```

The unit tests check each tax at its edges: ₹12,75,000 and one rupee more, £100,000 to £125,140, €48,013 and €36,497. Singapore, New York and California are checked against the cumulative figures their tax authorities print. The browser tests need Chromium, which `npx playwright install chromium` downloads.

## Licence

MIT
