// Planner state and arithmetic for The Household Budget Book.
//
// State is the household's monthly plan: income before taxes, taxes withheld
// (an example estimate the user replaces from their payslip), and one monthly
// dollar amount per budget line. It is kept in memory and saved to
// localStorage on every change, so a household's own plan survives a reload
// without ever leaving their browser.

import {
  BLS_ANNUAL_INCOME_BEFORE_TAXES,
  CATEGORIES,
  benchmarkPlan,
  monthly,
  monthlySavingsLine,
  monthlySpending,
} from './data.js';

const STORAGE_KEY = 'household-budget-book-plan-v1';

// Default taxes withheld: 15% of gross monthly income, labelled in the UI as
// an example estimate to replace from a payslip — it is an input, not a fact.
export function defaultTaxes(incomeMonthly) {
  return Math.round(incomeMonthly * 0.15);
}

export function defaultState() {
  const income = monthly(BLS_ANNUAL_INCOME_BEFORE_TAXES);
  return {
    incomeMonthly: income,
    taxesMonthly: defaultTaxes(income),
    plan: benchmarkPlan(),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const state = defaultState();
    if (Number.isFinite(parsed.incomeMonthly) && parsed.incomeMonthly > 0) {
      state.incomeMonthly = Math.round(parsed.incomeMonthly);
    }
    if (Number.isFinite(parsed.taxesMonthly) && parsed.taxesMonthly >= 0) {
      state.taxesMonthly = Math.round(parsed.taxesMonthly);
    }
    if (parsed.plan && typeof parsed.plan === 'object') {
      for (const c of CATEGORIES) {
        const v = parsed.plan[c.id];
        if (Number.isFinite(v) && v >= 0) state.plan[c.id] = Math.round(v);
      }
    }
    return state;
  } catch (err) {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Private browsing can refuse storage; the plan still works in memory.
  }
}

export function resetToBenchmark() {
  const state = defaultState();
  saveState(state);
  return state;
}

// --- Derived figures (all monthly dollars unless named) --------------------

export function takeHome(state) {
  return Math.max(0, state.incomeMonthly - state.taxesMonthly);
}

export function spending(state) {
  return monthlySpending(state.plan);
}

export function leftover(state) {
  // Take-home minus every allocated line, pensions included: the pensions
  // line is money set aside, so it is not left over to spend.
  return takeHome(state) - spending(state) - monthlySavingsLine(state.plan);
}

export function savingsRate(state) {
  const home = takeHome(state);
  if (home <= 0) return 0;
  return ((monthlySavingsLine(state.plan) + Math.max(0, leftover(state))) / home) * 100;
}

// 50/30/20 split of take-home pay: needs, wants, savings (pensions line
// plus whatever is left over — the money actually available to save).
export function ruleSplit(state) {
  const home = takeHome(state);
  const needs = CATEGORIES.filter((c) => c.bucket === 'needs')
    .reduce((sum, c) => sum + (state.plan[c.id] || 0), 0);
  const wants = CATEGORIES.filter((c) => c.bucket === 'wants')
    .reduce((sum, c) => sum + (state.plan[c.id] || 0), 0);
  const savings = monthlySavingsLine(state.plan) + Math.max(0, leftover(state));
  const pct = (v) => (home > 0 ? (v / home) * 100 : 0);
  return {
    needs: { amount: needs, pct: pct(needs) },
    wants: { amount: wants, pct: pct(wants) },
    savings: { amount: savings, pct: pct(savings) },
  };
}

// Months to reach a savings goal at a fixed monthly contribution.
export function monthsToGoal(goal, saved, monthlyContribution) {
  const remaining = goal - saved;
  if (remaining <= 0) return 0;
  if (monthlyContribution <= 0) return Infinity;
  return Math.ceil(remaining / monthlyContribution);
}

export function formatUSD(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
}

export function formatPct(n) {
  return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
}

// The whole plan as CSV text (monthly and annual columns), for download.
export function planToCSV(state, period) {
  const rows = [['Category', 'Bucket', 'Monthly ($)', 'Annual ($)']];
  for (const c of CATEGORIES) {
    const m = state.plan[c.id] || 0;
    rows.push([c.label, c.bucket, String(m), String(m * 12)]);
  }
  rows.push(['Income before taxes', 'income', String(state.incomeMonthly), String(state.incomeMonthly * 12)]);
  rows.push(['Taxes withheld', 'taxes', String(state.taxesMonthly), String(state.taxesMonthly * 12)]);
  rows.push(['Take-home pay', 'income', String(takeHome(state)), String(takeHome(state) * 12)]);
  rows.push(['Total spending', 'total', String(spending(state)), String(spending(state) * 12)]);
  rows.push(['Left over', 'total', String(leftover(state)), String(leftover(state) * 12)]);
  return rows.map((r) => r.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(',')).join('\n') + '\n';
}
