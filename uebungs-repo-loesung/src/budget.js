// Compares spending per category with the monthly budgets.
const { categoryOf } = require('./filter');

// Turns {"essen": 200, "Freizeit": 15.5} into a Map of category -> cents.
// Category names are lower case, like --kategorie.
function parseBudgets(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Die Budgetdatei muss ein Objekt sein, zum Beispiel {"essen": 200}.');
  }
  const budgets = new Map();
  for (const [name, amount] of Object.entries(raw)) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Das Budget für "${name}" muss eine Zahl größer als 0 sein.`);
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(String(amount)) ||
        !Number.isSafeInteger(Math.round(amount * 100))) {
      throw new Error('Das Budget muss in ganzen Cent darstellbar sein.');
    }
    budgets.set(name.toLowerCase(), Math.round(amount * 100));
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
    spent.set(category, (spent.get(category) || 0) + Math.round(e.amount * 100));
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
