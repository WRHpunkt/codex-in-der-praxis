const test = require('node:test');
const assert = require('node:assert');
const { formatAmount, formatList } = require('../src/format');

test('formats amounts the German way', () => {
  assert.strictEqual(formatAmount(12.5), '12,50 €');
  assert.strictEqual(formatAmount(30), '30,00 €');
});

test('shows "sonstiges" when an expense has no category', () => {
  const lines = formatList([{ id: 8, date: '2026-12-09', amount: 4.25, description: 'Briefmarken' }]);
  assert.deepStrictEqual(lines, ['#8 2026-12-09 4,25 € Briefmarken (sonstiges)']);
});

test('says so when there is nothing to show', () => {
  assert.deepStrictEqual(formatList([]), ['Keine Ausgaben.']);
});
