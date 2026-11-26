// Budget data for The Household Budget Book.
//
// Every benchmark figure is the U.S. Bureau of Labor Statistics, Consumer
// Expenditure Survey 2023, Report 1112, Table A: average ANNUAL expenditures
// for all consumer units (nominal dollars). Monthly figures are annual / 12,
// rounded to the nearest dollar. Source:
// https://www.bls.gov/opub/reports/consumer-expenditures/2023/
//
// The planner's default plan IS the national average: the same figures,
// split into the lines a household actually budgets with. Food is split into
// groceries (at home) and dining out (away from home) because the 50/30/20
// rule treats them differently; the two lines add back to the BLS food total.

export const BLS_YEAR = 2023;
export const BLS_SOURCE_URL = 'https://www.bls.gov/opub/reports/consumer-expenditures/2023/';
export const BLS_SOURCE_LABEL = 'U.S. Bureau of Labor Statistics, Consumer Expenditure Survey 2023 (Report 1112, Table A)';

// Average annual income before taxes, all consumer units, BLS CE 2023.
export const BLS_ANNUAL_INCOME_BEFORE_TAXES = 101805;

// One budget line: id, label, BLS annual dollars, 50/30/20 bucket, note.
export const CATEGORIES = [
  { id: 'housing', label: 'Housing', annual: 25436, bucket: 'needs',
    note: 'Shelter $15,499, utilities $4,625, operations $1,985, housekeeping $818, furnishings $2,508.' },
  { id: 'transport', label: 'Transportation', annual: 13174, bucket: 'needs',
    note: 'Vehicle purchases $5,539, gasoline $2,449, other vehicle expenses $3,845, public transport $1,096.' },
  { id: 'groceries', label: 'Groceries (food at home)', annual: 6053, bucket: 'needs',
    note: 'BLS food at home, $6,053 of the $9,985 food total.' },
  { id: 'dining', label: 'Dining out (food away)', annual: 3933, bucket: 'wants',
    note: 'BLS food away from home, $3,933 of the $9,985 food total.' },
  { id: 'healthcare', label: 'Healthcare', annual: 6159, bucket: 'needs',
    note: 'Health insurance, medical services, drugs and supplies.' },
  { id: 'pensions', label: 'Pensions & personal insurance', annual: 9556, bucket: 'savings',
    note: 'Pensions and Social Security $9,011; life and other personal insurance $546. Counted as savings, not spending.' },
  { id: 'entertainment', label: 'Entertainment', annual: 3635, bucket: 'wants',
    note: 'Fees, admissions, audio/visual equipment and services, pets, toys and playground equipment.' },
  { id: 'apparel', label: 'Apparel', annual: 2041, bucket: 'wants',
    note: 'Clothing, footwear and apparel services.' },
  { id: 'education', label: 'Education', annual: 1656, bucket: 'needs',
    note: 'Tuition, textbooks and school supplies.' },
  { id: 'personal-care', label: 'Personal care', annual: 950, bucket: 'wants',
    note: 'Personal care products and services.' },
  { id: 'alcohol-tobacco', label: 'Alcohol & tobacco', annual: 1007, bucket: 'wants',
    note: 'Alcoholic beverages $637; tobacco products $370.' },
  { id: 'contributions', label: 'Cash contributions', annual: 2378, bucket: 'wants',
    note: 'Cash given to people and organisations outside the household.' },
  { id: 'misc', label: 'Miscellaneous', annual: 1184, bucket: 'wants',
    note: 'BLS miscellaneous category.' },
  { id: 'reading', label: 'Reading', annual: 117, bucket: 'wants',
    note: 'Books, magazines and newspapers.' },
];

// BLS total annual expenditures, all consumer units, 2023. The category
// lines above sum to this total.
export const BLS_ANNUAL_TOTAL = 77280;

export const BUCKETS = {
  needs: { label: 'Needs', target: 50, hint: 'Housing, transport, groceries, healthcare, education.' },
  wants: { label: 'Wants', target: 30, hint: 'Dining out, entertainment, apparel, personal care and the rest.' },
  savings: { label: 'Savings', target: 20, hint: 'Pensions and insurance, plus whatever is left over.' },
};

// Monthly figure for a category: annual / 12, rounded.
export function monthly(annual) {
  return Math.round(annual / 12);
}

// The national-average plan, in monthly dollars.
export function benchmarkPlan() {
  const plan = {};
  for (const c of CATEGORIES) plan[c.id] = monthly(c.annual);
  return plan;
}

// Sum of the plan's monthly spending, excluding the pensions line (savings).
export function monthlySpending(plan) {
  return CATEGORIES.filter((c) => c.bucket !== 'savings')
    .reduce((sum, c) => sum + (plan[c.id] || 0), 0);
}

export function monthlySavingsLine(plan) {
  return plan.pensions || 0;
}
