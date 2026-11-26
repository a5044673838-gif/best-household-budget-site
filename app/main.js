// Entry point for The Household Budget Book.
//
// A hash router (one page per section, every section reached by a link) plus
// one delegated event listener for every control on the site. State lives in
// planner.js; views.js renders; charts.js draws. Nothing here fetches from
// the network: the whole site is its own files.

import { CATEGORIES } from './data.js';
import {
  defaultTaxes,
  loadState,
  resetToBenchmark,
  saveState,
  planToCSV,
} from './planner.js';
import {
  VIEWS,
  goalResultText,
  navHtml,
  plannerGaugeHtml,
  plannerTotalsHtml,
  viewBenchmarks,
  viewGoals,
  viewMethods,
  viewOverview,
  viewPlanner,
} from './views.js';

const state = loadState();
let period = 'monthly';
let currentView = 'overview';

const app = document.getElementById('app');
const nav = document.getElementById('nav');

function render() {
  nav.innerHTML = navHtml(currentView);
  let html = '';
  if (currentView === 'overview') html = viewOverview(state, period);
  else if (currentView === 'planner') html = viewPlanner(state, period);
  else if (currentView === 'benchmarks') html = viewBenchmarks(state, period);
  else if (currentView === 'goals') html = viewGoals(state, period);
  else html = viewMethods();
  app.innerHTML = html;
  if (currentView === 'goals') updateGoalResult();
  window.scrollTo(0, 0);
}

function updateGoalResult() {
  const el = document.getElementById('goal-result');
  if (el) el.textContent = goalResultText();
}

function route() {
  const hash = (location.hash || '#/overview').replace(/^#\//, '');
  currentView = VIEWS.includes(hash) ? hash : 'overview';
  render();
}

// Keep a category's slider and number box showing the same value.
function syncCategoryInputs(id, value) {
  document.querySelectorAll('[data-action="set-cat"][data-id="' + id + '"]').forEach((el) => {
    if (el !== document.activeElement) el.value = String(value);
  });
}

function downloadCSV() {
  const blob = new Blob([planToCSV(state, period)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'household-budget-plan.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Refresh the planner's totals line and gauge in place, so typing in an
// input or dragging a slider never loses focus to a re-render.
function refreshPlannerTotals() {
  const totals = document.getElementById('totals-line');
  if (totals) totals.innerHTML = plannerTotalsHtml(state, period);
  const gauge = document.getElementById('planner-gauge');
  if (gauge) gauge.innerHTML = plannerGaugeHtml(state);
}

// One listener for every control: inputs update state and the totals in
// place; buttons act at once.
document.addEventListener('input', (event) => {
  const el = event.target;
  const action = el.dataset.action;
  if (!action) return;
  if (action === 'set-income') {
    const v = Math.max(0, Math.round(Number(el.value) || 0));
    state.incomeMonthly = v;
    state.taxesMonthly = defaultTaxes(v);
    saveState(state);
    const taxes = document.getElementById('in-taxes');
    if (taxes && taxes !== document.activeElement) taxes.value = String(state.taxesMonthly);
    refreshPlannerTotals();
  } else if (action === 'set-taxes') {
    state.taxesMonthly = Math.max(0, Math.round(Number(el.value) || 0));
    saveState(state);
    refreshPlannerTotals();
  } else if (action === 'set-cat') {
    const id = el.dataset.id;
    if (!CATEGORIES.some((c) => c.id === id)) return;
    const v = Math.max(0, Math.round(Number(el.value) || 0));
    state.plan[id] = v;
    saveState(state);
    syncCategoryInputs(id, v);
    refreshPlannerTotals();
  } else if (action === 'goal-input') {
    updateGoalResult();
  }
});

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'period') {
    period = el.dataset.period === 'annual' ? 'annual' : 'monthly';
    render();
  } else if (action === 'reset-benchmark') {
    const fresh = resetToBenchmark();
    state.incomeMonthly = fresh.incomeMonthly;
    state.taxesMonthly = fresh.taxesMonthly;
    state.plan = fresh.plan;
    render();
  } else if (action === 'download-csv') {
    downloadCSV();
  }
});

window.addEventListener('hashchange', route);

// Ready flag for automated checks: the page is fully rendered.
route();
window.__shotReady = true;
