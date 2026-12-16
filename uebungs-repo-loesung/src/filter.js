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

// from and to look like "2026-12-01" and are both included.
// undefined means "no limit on that side".
function byDateRange(expenses, from, to) {
  return expenses.filter((e) => (from === undefined || e.date >= from) && (to === undefined || e.date <= to));
}

// Newest date first; on the same day the later entry first.
function newestFirst(expenses) {
  return expenses.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

// Oldest date first; on the same day the earlier entry first.
function oldestFirst(expenses) {
  return expenses.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

// Keeps the first `limit` expenses. undefined means "no limit".
function applyLimit(expenses, limit) {
  if (limit === undefined) return expenses;
  return expenses.slice(0, limit);
}

// Whole cents of an amount in euros. Math.round(amount * 100) alone is not
// enough: 0.29 * 100 is 28.999999999999996, and for very large amounts even
// the rounded value can be off by a cent (40000000000000.02 * 100 rounds to
// 4000000000000003). So the neighbours of the rounded value are checked too:
// the cent value whose cents / 100 gives back exactly this number wins. If
// none or several do, the amount cannot be counted to the cent.
function toCents(amount) {
  const near = Math.round(amount * 100);
  const matches = [near - 2, near - 1, near, near + 1, near + 2]
    .filter((cents) => Number.isSafeInteger(cents) && cents / 100 === amount);
  if (matches.length !== 1) {
    throw new Error(`Der Betrag ${amount} lässt sich nicht centgenau rechnen.`);
  }
  return matches[0];
}

// Back from whole cents to euros, but only if the euro number shows exactly
// these cents again. Very large sums would otherwise be printed a cent off.
function fromCents(cents) {
  if (!Number.isSafeInteger(cents) || toCentsOrNull(cents / 100) !== cents) {
    throw new Error('Die Summe ist zu groß, um sie centgenau anzuzeigen.');
  }
  return cents / 100;
}

function toCentsOrNull(amount) {
  try {
    return toCents(amount);
  } catch {
    return null;
  }
}

// Check each addition before using the sum in a report or budget.
function addCents(sum, cents) {
  const next = sum + cents;
  if (!Number.isSafeInteger(next)) {
    throw new Error('Die Summe ist zu groß, um sie centgenau zu berechnen.');
  }
  return next;
}

function totalCents(expenses) {
  return expenses.reduce((sum, e) => addCents(sum, toCents(e.amount)), 0);
}

// Adds up in whole cents: decimal fractions like 0.1 have no exact binary
// form, so adding them as numbers leaves tiny errors (0.1 + 0.2 = 0.30000000000000004).
function total(expenses) {
  return fromCents(totalCents(expenses));
}

// One entry per category: highest total first, equal totals by name.
function totalsByCategory(expenses) {
  const groups = new Map();
  for (const e of expenses) {
    const category = categoryOf(e);
    groups.set(category, (groups.get(category) || []).concat(e));
  }
  return [...groups]
    .map(([category, items]) => ({ category, total: total(items) }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

module.exports = {
  DEFAULT_CATEGORY,
  toCents,
  fromCents,
  addCents,
  totalCents,
  categoryOf,
  byMonth,
  byCategory,
  byDateRange,
  newestFirst,
  oldestFirst,
  applyLimit,
  total,
  totalsByCategory,
};
