const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { totalsByCategory } = require('../src/filter');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'four-expenses.json');

function run(...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    env: { ...process.env, AUSGABEN_FILE: FIXTURE },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

// Criteria 1 and 2: one line per category, missing category as "sonstiges"
test('summe --nach-kategorie lists every category and the total', () => {
  const { code, out } = run('summe', '--nach-kategorie');
  assert.strictEqual(code, 0);
  assert.strictEqual(out, 'auto: 30,00 €\nessen: 16,25 €\nsonstiges: 4,25 €\nSumme: 50,50 €\n');
});

// Criterion 3: highest total first, equal totals by name
test('totalsByCategory sorts by total, then by name', () => {
  const rows = totalsByCategory([
    { id: 1, date: '2026-12-01', amount: 5, description: 'a', category: 'kino' },
    { id: 2, date: '2026-12-02', amount: 9, description: 'b', category: 'essen' },
    { id: 3, date: '2026-12-03', amount: 5, description: 'c', category: 'buecher' },
  ]);
  assert.deepStrictEqual(rows.map((r) => r.category), ['essen', 'buecher', 'kino']);
});

// Criterion 4: works together with --monat and --kategorie
test('--nach-kategorie combines with --monat', () => {
  const { out } = run('summe', '--nach-kategorie', '--monat', '2026-12');
  assert.strictEqual(out, 'essen: 16,25 €\nsonstiges: 4,25 €\nSumme: 20,50 €\n');
});

test('--nach-kategorie combines with --kategorie', () => {
  const { out } = run('summe', '--kategorie', 'essen', '--nach-kategorie');
  assert.strictEqual(out, 'essen: 16,25 €\nSumme: 16,25 €\n');
});

// Criterion 5: nothing left
test('--nach-kategorie says so when nothing is left', () => {
  const { out } = run('summe', '--nach-kategorie', '--monat', '2025-01');
  assert.strictEqual(out, 'Keine Ausgaben.\n');
});

// Criterion 6 is covered by "summe adds up a month" in cli.test.js.
