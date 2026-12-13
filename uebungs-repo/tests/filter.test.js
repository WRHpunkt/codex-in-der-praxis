const test = require('node:test');
const assert = require('node:assert');
const { byMonth, byCategory, total } = require('../src/filter');
const expenses = require('./fixtures/four-expenses.json');

test('byMonth keeps the expenses of one month', () => {
  const ids = byMonth(expenses, '2026-12').map((e) => e.id);
  assert.deepStrictEqual(ids, [5, 8, 11]);
});

test('byCategory treats a missing category as "sonstiges"', () => {
  const ids = byCategory(expenses, 'sonstiges').map((e) => e.id);
  assert.deepStrictEqual(ids, [8]);
});

test('total adds up all amounts', () => {
  assert.strictEqual(total(expenses), 50.5);
});
