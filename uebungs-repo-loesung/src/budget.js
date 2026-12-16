// Compares spending per category with the monthly budgets.
const { categoryOf, toCents, addCents } = require('./filter');

// Turns the digits of a positive number like "15.5", "1.50" or "1e2" into
// whole cents without floating point arithmetic. Returns null when the
// number has more than two decimal places or is above
// Number.MAX_SAFE_INTEGER cents.
function decimalToCents(text) {
  const match = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
  if (!match) return null;
  const [, whole, fraction = '', exponent = '0'] = match;
  let digits = (whole + fraction).replace(/^0+(?=\d)/, '');
  let zeros = Number(exponent) - fraction.length + 2; // cents = digits * 10^zeros
  while (zeros < 0 && digits.length > 1 && digits.endsWith('0')) {
    digits = digits.slice(0, -1);
    zeros += 1;
  }
  if (zeros < 0 || digits.length + zeros > 16) return null;
  const cents = Number(digits + '0'.repeat(zeros));
  return Number.isSafeInteger(cents) ? cents : null;
}

// 1234 -> "12.34", the way the amount would be written in the JSON file.
function centsToDecimal(cents) {
  const rest = cents % 100;
  return `${(cents - rest) / 100}.${String(rest).padStart(2, '0')}`;
}

// Turns {"essen": 200, "Freizeit": 15.5} into a Map of category -> cents.
// Category names are lower case, like --kategorie.
// sources maps a name to the original digits from the budget file
// (see numberSources in store.js). Without them the digits come from the
// JS number, and amounts that several cent values share are rejected.
function parseBudgets(raw, sources = new Map()) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Die Budgetdatei muss ein Objekt sein, zum Beispiel {"essen": 200}.');
  }
  const budgets = new Map();
  for (const [name, amount] of Object.entries(raw)) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Das Budget für "${name}" muss eine Zahl größer als 0 sein.`);
    }
    const source = sources.get(name);
    const exact = source !== undefined && Number(source) === amount;
    const cents = decimalToCents(exact ? source : String(amount));
    const ambiguous = !exact && cents !== null &&
      [cents - 1, cents + 1].some((c) => c > 0 && Number(centsToDecimal(c)) === amount);
    if (cents === null || ambiguous) {
      throw new Error('Das Budget muss in ganzen Cent darstellbar sein.');
    }
    budgets.set(name.toLowerCase(), cents);
  }
  return budgets;
}

// One row per category: first every category with a budget (by name),
// then categories with spending but no budget (by name).
// All amounts in whole cents; budgetCents is null when there is no budget.
function budgetStatus(expenses, budgets) {
  const spent = new Map();
  for (const e of expenses) {
    const category = categoryOf(e);
    spent.set(category, addCents(spent.get(category) || 0, toCents(e.amount)));
  }
  const byName = (a, b) => a.localeCompare(b);
  const withBudget = [...budgets.keys()].sort(byName).map((category) => ({
    category,
    spentCents: spent.get(category) || 0,
    budgetCents: budgets.get(category),
  }));
  const withoutBudget = [...spent.keys()]
    .filter((category) => !budgets.has(category))
    .sort(byName)
    .map((category) => ({ category, spentCents: spent.get(category), budgetCents: null }));
  return withBudget.concat(withoutBudget);
}

module.exports = { parseBudgets, budgetStatus };
