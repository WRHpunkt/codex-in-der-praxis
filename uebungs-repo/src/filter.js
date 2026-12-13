// Decides which expenses "list" and "summe" work with.

// Expenses saved without a category count as "sonstiges".
const DEFAULT_CATEGORY = 'sonstiges';

function categoryOf(expense) {
  return expense.category || DEFAULT_CATEGORY;
}

// month looks like "2026-12". undefined means "every month".
function byMonth(expenses, month) {
  if (month === undefined) return expenses.slice();
  return expenses.filter((e) => e.date.startsWith(month + '-'));
}

// category undefined means "every category".
function byCategory(expenses, category) {
  if (category === undefined) return expenses.slice();
  return expenses.filter((e) => categoryOf(e) === category);
}

// Newest date first; on the same day the later entry first.
function newestFirst(expenses) {
  return expenses.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

// Keeps the first `limit` expenses. undefined means "no limit".
function applyLimit(expenses, limit) {
  if (limit === undefined) return expenses;
  return expenses.slice(0, limit);
}

function total(expenses) {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

module.exports = { DEFAULT_CATEGORY, categoryOf, byMonth, byCategory, newestFirst, applyLimit, total };
