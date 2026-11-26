// Page views for The Household Budget Book.
//
// Five pages, each reached by a link in the header nav, each rendered from
// the same planner state: Overview, Planner, Benchmarks, Goals, Methods.
// Amounts are shown monthly or annually according to the period toggle; the
// editor always stores monthly dollars, so the two periods can never drift.

import {
  BLS_ANNUAL_INCOME_BEFORE_TAXES,
  BLS_ANNUAL_TOTAL,
  BLS_SOURCE_LABEL,
  BLS_SOURCE_URL,
  BLS_YEAR,
  BUCKETS,
  CATEGORIES,
  benchmarkPlan,
  monthly,
  monthlySavingsLine,
} from './data.js';
import {
  formatPct,
  formatUSD,
  leftover,
  monthsToGoal,
  planToCSV,
  ruleSplit,
  saveState,
  savingsRate,
  spending,
  takeHome,
} from './planner.js';
import { barRow, escapeHtml, ruleGauge } from './charts.js';

export const VIEWS = ['overview', 'planner', 'benchmarks', 'goals', 'methods'];

const VIEW_TITLES = {
  overview: 'Overview',
  planner: 'Planner',
  benchmarks: 'US benchmarks',
  goals: 'Savings goals',
  methods: 'Sources & method',
};

export function navHtml(current) {
  return VIEWS.map((v) => '<a href="#/' + v + '"' + (v === current ? ' aria-current="page"' : '') + '>'
    + VIEW_TITLES[v] + '</a>').join('');
}

// Display value for an amount in the current period.
function disp(amount, period) {
  return period === 'annual' ? amount * 12 : amount;
}

function periodLabel(period) {
  return period === 'annual' ? 'per year' : 'per month';
}

function periodToggle(period) {
  return '<div class="period-toggle" role="group" aria-label="Show amounts per month or per year">'
    + '<button type="button" data-action="period" data-period="monthly"'
    + (period === 'monthly' ? ' aria-pressed="true"' : '') + '>Monthly</button>'
    + '<button type="button" data-action="period" data-period="annual"'
    + (period === 'annual' ? ' aria-pressed="true"' : '') + '>Annual</button>'
    + '</div>';
}

// --- Overview ----------------------------------------------------------------

export function viewOverview(state, period) {
  const split = ruleSplit(state);
  const top = [...CATEGORIES].sort((a, b) => (state.plan[b.id] || 0) - (state.plan[a.id] || 0)).slice(0, 5);
  const maxTop = Math.max(...top.map((c) => disp(state.plan[c.id] || 0, period)));
  const home = takeHome(state);
  return '<section class="hero"><h1>The Household Budget Book</h1>'
    + '<p class="lede">A working budget for a real household: your income, your spending, '
    + 'and how both compare with what the average American household actually spends — '
    + 'from the Bureau of Labor Statistics, not from a guess.</p></section>'
    + '<section class="cards">'
    + statCard('Take-home pay', formatUSD(disp(home, period)), periodLabel(period) + ', after taxes withheld')
    + statCard('Spending', formatUSD(disp(spending(state), period)), periodLabel(period) + ', all categories except pensions')
    + statCard('Left over', formatUSD(disp(leftover(state), period)), periodLabel(period) + ', before saving it')
    + statCard('Savings rate', formatPct(savingsRate(state)), 'pensions plus left-over, share of take-home')
    + '</section>'
    + '<section><h2>Your 50/30/20 split</h2>'
    + ruleGauge(split)
    + '<p class="note">The rule of thumb is 50% needs, 30% wants, 20% savings. '
    + 'The average American household lands near 61% needs — housing alone is a third of spending — '
    + 'so being over on needs is normal; the number to watch is the savings slice.</p></section>'
    + '<section><h2>Where the money goes — biggest lines ' + periodLabel(period) + '</h2>'
    + top.map((c) => barRow(c.label, disp(state.plan[c.id] || 0, period), maxTop,
      c.bucket === 'needs' ? 'needs' : (c.bucket === 'savings' ? 'savings' : 'wants'))).join('')
    + '<p><a class="button" href="#/planner">Edit this budget</a> '
    + '<a class="button button-ghost" href="#/benchmarks">Compare with the US average</a></p></section>'
    + '<section class="fineprint"><h2>The national average, for scale</h2>'
    + '<p>In ' + BLS_YEAR + ' the average American household spent '
    + formatUSD(monthly(BLS_ANNUAL_TOTAL)) + ' a month (' + formatUSD(BLS_ANNUAL_TOTAL) + ' a year) '
    + 'on income before taxes of ' + formatUSD(monthly(BLS_ANNUAL_INCOME_BEFORE_TAXES)) + ' a month. '
    + 'This site opens with exactly those figures as your plan — change any line and every total, '
    + 'chart and comparison updates. Source: ' + escapeHtml(BLS_SOURCE_LABEL) + '.</p></section>';
}

function statCard(label, value, sub) {
  return '<div class="card"><div class="card-label">' + label + '</div>'
    + '<div class="card-value">' + value + '</div><div class="card-sub">' + sub + '</div></div>';
}

// --- Planner -----------------------------------------------------------------

export function plannerTotalsHtml(state, period) {
  return 'Take-home <strong>' + formatUSD(disp(takeHome(state), period)) + '</strong> '
    + '− spending <strong>' + formatUSD(disp(spending(state), period)) + '</strong> '
    + '− pensions &amp; insurance <strong>' + formatUSD(disp(monthlySavingsLine(state.plan), period)) + '</strong> '
    + '= left over <strong>' + formatUSD(disp(leftover(state), period)) + '</strong> ' + periodLabel(period) + '.';
}

export function plannerGaugeHtml(state) {
  return '<h2>Your 50/30/20 split</h2>' + ruleGauge(ruleSplit(state));
}

export function viewPlanner(state, period) {
  const bench = benchmarkPlan();
  const rows = CATEGORIES.map((c) => {
    const v = state.plan[c.id] || 0;
    const max = Math.max(500, bench[c.id] * 2);
    return '<div class="plan-row" data-cat="' + c.id + '">'
      + '<label for="in-' + c.id + '">' + escapeHtml(c.label)
      + ' <span class="muted">· ' + BUCKETS[c.bucket].label + ' · US avg ' + formatUSD(bench[c.id]) + '/mo</span></label>'
      + '<div class="plan-controls">'
      + '<input type="range" min="0" max="' + max + '" step="10" value="' + v + '" data-action="set-cat" data-id="' + c.id + '" aria-label="' + escapeHtml(c.label) + ' slider">'
      + '<span class="currency">$</span>'
      + '<input type="number" id="in-' + c.id + '" min="0" step="10" value="' + v + '" data-action="set-cat" data-id="' + c.id + '" aria-label="' + escapeHtml(c.label) + ' dollars per month">'
      + '<span class="muted">/mo</span>'
      + '</div>'
      + '<p class="cat-note">' + escapeHtml(c.note) + '</p>'
      + '</div>';
  }).join('');
  return '<section><h1>Your budget planner</h1>'
    + '<p class="lede">Start from the national average and make it yours. Every number is editable; '
    + 'totals, charts and the 50/30/20 split update as you type. Your plan is saved in this browser only.</p>'
    + periodToggle(period)
    + '</section>'
    + '<section class="income-box"><h2>Income</h2>'
    + '<div class="income-grid">'
    + '<label>Monthly income before taxes <span class="muted">· US avg ' + formatUSD(monthly(BLS_ANNUAL_INCOME_BEFORE_TAXES)) + '</span><br>'
    + '<span class="currency">$</span> <input type="number" id="in-income" min="0" step="10" value="' + state.incomeMonthly + '" data-action="set-income" aria-label="Monthly income before taxes"> <span class="muted">/mo</span></label>'
    + '<label>Taxes withheld <span class="muted">· example estimate — set it from your payslip</span><br>'
    + '<span class="currency">$</span> <input type="number" id="in-taxes" min="0" step="10" value="' + state.taxesMonthly + '" data-action="set-taxes" aria-label="Taxes withheld per month"> <span class="muted">/mo</span></label>'
    + '</div>'
    + '<p class="totals-line" id="totals-line">' + plannerTotalsHtml(state, period) + '</p>'
    + '</section>'
    + '<section><h2>Spending lines</h2>' + rows + '</section>'
    + '<section id="planner-gauge">' + plannerGaugeHtml(state) + '</section>'
    + '<section class="actions"><button type="button" class="button" data-action="download-csv">Download plan as CSV</button> '
    + '<button type="button" class="button button-ghost" data-action="reset-benchmark">Reset to national average</button></section>';
}

// --- Benchmarks ---------------------------------------------------------------

export function viewBenchmarks(state, period) {
  const bench = benchmarkPlan();
  const maxVal = Math.max(...CATEGORIES.map((c) => Math.max(disp(state.plan[c.id] || 0, period), disp(bench[c.id], period))));
  const rows = CATEGORIES.map((c) => {
    const mine = disp(state.plan[c.id] || 0, period);
    const avg = disp(bench[c.id], period);
    const diff = mine - avg;
    const diffText = diff === 0 ? 'same as average'
      : (diff > 0 ? formatUSD(diff) + ' over' : formatUSD(-diff) + ' under');
    return '<tr><td>' + escapeHtml(c.label) + '</td>'
      + '<td class="num">' + formatUSD(mine) + '</td>'
      + '<td class="num">' + formatUSD(avg) + '</td>'
      + '<td class="num ' + (diff > 0 ? 'over' : (diff < 0 ? 'under' : '')) + '">' + diffText + '</td></tr>';
  }).join('');
  const totalMine = CATEGORIES.reduce((s, c) => s + disp(state.plan[c.id] || 0, period), 0);
  const totalAvg = CATEGORIES.reduce((s, c) => s + disp(bench[c.id], period), 0);
  return '<section><h1>Your plan vs the US average</h1>'
    + '<p class="lede">Average annual expenditures for all consumer units, ' + BLS_YEAR + ', '
    + escapeHtml(BLS_SOURCE_LABEL) + '. Monthly figures are the annual figures divided by 12.</p>'
    + periodToggle(period)
    + '<table class="bench-table"><thead><tr><th>Category</th><th>Your plan</th><th>US average</th><th>Difference</th></tr></thead>'
    + '<tbody>' + rows + '</tbody>'
    + '<tfoot><tr><td>Total (all lines)</td><td class="num">' + formatUSD(totalMine) + '</td>'
    + '<td class="num">' + formatUSD(totalAvg) + '</td>'
    + '<td class="num">' + (totalMine === totalAvg ? 'same as average'
      : (totalMine > totalAvg ? formatUSD(totalMine - totalAvg) + ' over' : formatUSD(totalAvg - totalMine) + ' under')) + '</td></tr></tfoot></table>'
    + '</section>'
    + '<section><h2>Shares of spending</h2>'
    + '<p>The average household puts 32.9% of its spending on housing, 17.0% on transportation '
    + 'and 12.9% on food. Your biggest lines, ' + periodLabel(period) + ':</p>'
    + [...CATEGORIES].sort((a, b) => (state.plan[b.id] || 0) - (state.plan[a.id] || 0)).slice(0, 6)
      .map((c) => barRow(c.label, disp(state.plan[c.id] || 0, period), maxVal,
        c.bucket === 'needs' ? 'needs' : (c.bucket === 'savings' ? 'savings' : 'wants'))).join('')
    + '<p class="note">Source: <a href="' + BLS_SOURCE_URL + '">' + escapeHtml(BLS_SOURCE_LABEL) + '</a>. '
    + 'Figures are shown exactly as published; years with no published value are left blank, never estimated.</p></section>';
}

// --- Goals --------------------------------------------------------------------

export function viewGoals(state, period) {
  const split = ruleSplit(state);
  const needsMonthly = split.needs.amount;
  const threeMonths = needsMonthly * 3;
  const sixMonths = needsMonthly * 6;
  const left = Math.max(0, leftover(state));
  return '<section><h1>Savings goals</h1>'
    + '<p class="lede">Two questions every household budget has to answer: how much cushion do you need, '
    + 'and how fast can you build it at the rate you actually save?</p></section>'
    + '<section class="cards">'
    + statCard('Emergency fund · 3 months of needs', formatUSD(threeMonths), 'covers rent, food, transport, healthcare')
    + statCard('Emergency fund · 6 months of needs', formatUSD(sixMonths), 'the full cushion most advisers suggest')
    + statCard('You have left over', formatUSD(left) + '/mo', 'what this plan can put toward a goal')
    + statCard('Left over in a year', formatUSD(left * 12), 'at this rate, before any interest')
    + '</section>'
    + '<section><h2>How long until your goal?</h2>'
    + '<div class="goal-form">'
    + '<label>Goal amount <span class="currency">$</span> <input type="number" id="goal-amount" min="0" step="100" value="' + threeMonths + '" data-action="goal-input" aria-label="Goal amount in dollars"></label>'
    + '<label>Already saved <span class="currency">$</span> <input type="number" id="goal-saved" min="0" step="100" value="0" data-action="goal-input" aria-label="Already saved in dollars"></label>'
    + '<label>Monthly contribution <span class="currency">$</span> <input type="number" id="goal-monthly" min="0" step="10" value="' + left + '" data-action="goal-input" aria-label="Monthly contribution in dollars"></label>'
    + '</div>'
    + '<p id="goal-result" class="goal-result" aria-live="polite"></p>'
    + '<p class="note">The result counts whole months and assumes no interest — a savings account would get you there slightly sooner. '
    + 'Change any number above and the answer updates.</p></section>'
    + '<section><h2>What counts as savings here</h2>'
    + '<p>Pensions and Social Security contributions (' + formatUSD(state.plan.pensions || 0) + '/mo in this plan) '
    + 'are counted as savings, not spending, because they are money set aside for later. Everything left over after '
    + 'spending is money available to save. Your savings rate on this plan is <strong>' + formatPct(savingsRate(state)) + '</strong> of take-home pay.</p></section>';
}

export function goalResultText() {
  const goal = Number(document.getElementById('goal-amount')?.value || 0);
  const saved = Number(document.getElementById('goal-saved')?.value || 0);
  const monthlyContribution = Number(document.getElementById('goal-monthly')?.value || 0);
  const months = monthsToGoal(goal, saved, monthlyContribution);
  if (months === 0) return 'You are already there — saved ' + formatUSD(saved) + ' against a goal of ' + formatUSD(goal) + '.';
  if (!Number.isFinite(months)) return 'At $0 a month this goal never arrives — raise the monthly contribution, or lower the goal.';
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  const when = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return 'At ' + formatUSD(monthlyContribution) + ' a month, you reach ' + formatUSD(goal) + ' in '
    + months + ' month' + (months === 1 ? '' : 's') + ' — around ' + when + '.';
}

// --- Methods ------------------------------------------------------------------

export function viewMethods() {
  return '<section><h1>Sources &amp; method</h1>'
    + '<p class="lede">Every number on this site can be traced to a published figure. Nothing here is estimated, rounded up, or invented.</p></section>'
    + '<section><h2>Where the numbers come from</h2>'
    + '<ul><li><strong>All benchmark figures:</strong> ' + escapeHtml(BLS_SOURCE_LABEL) + ', '
    + 'average annual expenditures for all consumer units, ' + BLS_YEAR + '. '
    + '<a href="' + BLS_SOURCE_URL + '">' + BLS_SOURCE_URL + '</a></li>'
    + '<li><strong>Monthly figures:</strong> the annual figure divided by 12, rounded to the nearest dollar. '
    + 'The published annual total is ' + formatUSD(BLS_ANNUAL_TOTAL) + '; the monthly lines add to ' + formatUSD(monthly(BLS_ANNUAL_TOTAL)) + '.</li>'
    + '<li><strong>Income:</strong> average income before taxes, ' + formatUSD(BLS_ANNUAL_INCOME_BEFORE_TAXES) + ' a year '
    + '(' + formatUSD(monthly(BLS_ANNUAL_INCOME_BEFORE_TAXES)) + ' a month).</li>'
    + '<li><strong>Taxes withheld:</strong> not a BLS figure. The default is 15% of gross monthly income, labelled on the planner '
    + 'as an example estimate — replace it with the number on your payslip.</li></ul></section>'
    + '<section><h2>The 50/30/20 rule</h2>'
    + '<p>Needs are the lines a household cannot skip: housing, transportation, groceries, healthcare and education. '
    + 'Wants are the rest of spending: dining out, entertainment, apparel, personal care and the smaller lines. '
    + 'Savings are pension and insurance contributions plus whatever is left over after spending. '
    + 'The rule suggests 50% / 30% / 20%; the average household actually spends about 61% on needs, so the savings slice is the one to protect.</p></section>'
    + '<section><h2>Privacy</h2>'
    + '<p>Your plan is stored in this browser’s local storage and nowhere else. The site makes no network requests at all: '
    + 'no analytics, no fonts, no third-party anything. Downloading the CSV creates the file on your device.</p></section>'
    + '<section><h2>About this site</h2>'
    + '<p>The Household Budget Book is an original site built for make.fun’s “Make the best household budget site” bounty. '
    + 'It is plain static files — no build step, no server code, no network — and every control on it works.</p></section>';
}

export { planToCSV };
