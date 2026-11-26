// Small chart helpers for The Household Budget Book.
//
// Everything is hand-drawn with plain HTML/CSS bars and inline SVG — no
// chart library, no network, no canvas. Bars are divs whose width is a
// percentage of the largest value in the set, so the picture is honest about
// the numbers behind it.

import { formatUSD } from './planner.js';

// A horizontal bar row: label, bar, value. `max` scales the bar; `tone` picks
// the colour class (needs / wants / savings / plain).
export function barRow(label, value, max, tone) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return '<div class="bar-row">'
    + '<div class="bar-label">' + escapeHtml(label) + '</div>'
    + '<div class="bar-track"><div class="bar-fill bar-' + tone + '" style="width:' + pct.toFixed(1) + '%"></div></div>'
    + '<div class="bar-value">' + formatUSD(value) + '</div>'
    + '</div>';
}

// A three-segment 50/30/20 gauge: one stacked bar plus a legend with the
// actual percentages beside the 50/30/20 targets.
export function ruleGauge(split) {
  const total = split.needs.pct + split.wants.pct + split.savings.pct;
  const seg = (part, cls) => {
    const w = total > 0 ? (part.pct / total) * 100 : 0;
    return '<div class="' + cls + '" style="width:' + w.toFixed(1) + '%"></div>';
  };
  const legend = (part, label, target) => {
    const over = part.pct - target;
    const verdict = Math.abs(over) < 0.5 ? 'on target'
      : (over > 0 ? formatPctSigned(over) + ' over' : formatPctSigned(-over) + ' under');
    return '<div class="gauge-item"><span class="dot dot-' + label.toLowerCase() + '"></span>'
      + '<strong>' + label + '</strong> ' + formatPct1(part.pct)
      + ' <span class="muted">(target ' + target + '%, ' + verdict + ')</span></div>';
  };
  return '<div class="gauge-bar">' + seg(split.needs, 'seg-needs') + seg(split.wants, 'seg-wants') + seg(split.savings, 'seg-savings') + '</div>'
    + '<div class="gauge-legend">'
    + legend(split.needs, 'Needs', 50)
    + legend(split.wants, 'Wants', 30)
    + legend(split.savings, 'Savings', 20)
    + '</div>';
}

function formatPct1(n) {
  return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
}

function formatPctSigned(n) {
  return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' pts';
}

export function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
