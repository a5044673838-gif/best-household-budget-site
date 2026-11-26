# best-household-budget-site

[![make.fun competition](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![make.fun rank](https://make.fun/badge/best-household-budget-site-20261126-1457/a5044673838-gif/best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![make.fun reward](https://make.fun/badge/best-household-budget-site-20261126-1457/a5044673838-gif/best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**The Household Budget Book** — a working household budget site: your income and spending against what the average American household actually spends, with an editable planner, a 50/30/20 split, benchmark comparisons and savings-goal calculators.

The site opens with the national average as your plan — the average household spent $6,440 a month in 2023 on income before taxes of $8,484 a month — and every line is editable: income, taxes withheld, and fourteen spending lines from housing ($2,120/mo) to reading ($10/mo). Change any number and the totals, the 50/30/20 gauge, the benchmark table and the savings-goal answers all update. It has five pages, each reached by a link: Overview, Planner, US benchmarks, Savings goals, and Sources & method. The plan is saved in the browser only, downloads as CSV, and the site makes no network requests at all.

## Data sources

- U.S. Bureau of Labor Statistics, Consumer Expenditure Survey 2023 (Report 1112, Table A) — average annual expenditures for all consumer units: total $77,280; income before taxes $101,805; housing $25,436; transportation $13,174; food $9,985; personal insurance and pensions $9,556; healthcare $6,159; entertainment $3,635; apparel $2,041; education $1,656; personal care $950; alcoholic beverages $637; tobacco $370; miscellaneous $1,184; cash contributions $2,378; reading $117. Monthly figures are the annual figures divided by 12, rounded to the nearest dollar. Figures are shown exactly as published; years with no published value are blank, never estimated.
- Taxes withheld is not a BLS figure: the default is 15% of gross monthly income, labelled on the planner as an example estimate to replace from a payslip.

## Run it

Serve the site locally:

```sh
node serve.ts
```

Then open <http://localhost:8080>.

Build the submission output (copies `app/` and `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` is a Node 22 program using only the standard library, plus the vendored `vendor/makefun-frontend.ts` from the make.fun kit (unchanged). The site itself is plain static files under `app/` with no build step and no network requests at runtime.

## Layout

- `main.ts` — the program that hands the site in (copies `app/` + `screenshots/`, writes `dossier.json`).
- `serve.ts` — tiny static server for local testing.
- `app/index.html` — the page shell (header nav, footer, module script).
- `app/main.js` — hash router and the one delegated listener for every control.
- `app/views.js` — the five pages: Overview, Planner, Benchmarks, Goals, Methods.
- `app/planner.js` — plan state, persistence, arithmetic (take-home, leftover, savings rate, 50/30/20, CSV).
- `app/data.js` — the BLS 2023 benchmark figures and category definitions.
- `app/charts.js` — hand-drawn bars and the 50/30/20 gauge.
- `app/style.css` — all styling, system fonts only.
- `screenshots/` — 3–4 real renders of the site in a browser.
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=75k23xv8&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
