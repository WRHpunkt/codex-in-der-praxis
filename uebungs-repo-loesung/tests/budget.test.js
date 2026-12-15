const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseBudgets } = require('../src/budget');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');
const FIXTURES = path.join(__dirname, 'fixtures');

function run(expensesFile, budgetFile, ...args) {
  const result = spawnSync(process.execPath, [BIN, 'budget', ...args], {
    env: { ...process.env, AUSGABEN_FILE: expensesFile, AUSGABEN_BUDGET_FILE: budgetFile },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

// Writes a JSON file into a fresh temporary folder and returns its path.
function tempJson(name, data) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ausgaben-budget-'));
  const file = path.join(dir, name);
  fs.writeFileSync(file, JSON.stringify(data));
  return file;
}

const FOUR = path.join(FIXTURES, 'four-expenses.json');
const BUDGET = path.join(FIXTURES, 'budget.json');

// Criteria 1 to 4: budgets by name, then categories without a budget,
// an overrun with its amount and a warning at the end
test('budget compares each category with its budget', () => {
  const { code, out } = run(FOUR, BUDGET, '--monat', '2026-12');
  assert.strictEqual(code, 0);
  assert.strictEqual(
    out,
    [
      'Budget 2026-12',
      'auto: 0,00 € von 50,00 € (0 %)',
      'essen: 16,25 € von 15,00 € (108 %) – überschritten um 1,25 €',
      'freizeit: 0,00 € von 15,00 € (0 %)',
      'sonstiges: 4,25 € (kein Budget)',
      'Warnung: 1 Kategorie über dem Budget.',
      '',
    ].join('\n')
  );
});

test('budget says so when every category is within its budget', () => {
  const { code, out } = run(FOUR, BUDGET, '--monat', '2026-11');
  assert.strictEqual(code, 0);
  assert.strictEqual(
    out,
    [
      'Budget 2026-11',
      'auto: 30,00 € von 50,00 € (60 %)',
      'essen: 0,00 € von 15,00 € (0 %)',
      'freizeit: 0,00 € von 15,00 € (0 %)',
      'Alle Kategorien im Budget.',
      '',
    ].join('\n')
  );
});

// Criterion 5: sums in whole cents; spending exactly the budget is not an overrun
test('budget counts in whole cents', () => {
  const { out } = run(path.join(FIXTURES, 'cent-amounts.json'), path.join(FIXTURES, 'budget-cents.json'), '--monat', '2027-01');
  assert.match(out, /^essen: 6,20 € von 6,20 € \(100 %\)$/m);
  assert.match(out, /Alle Kategorien im Budget\./);
});

// Criterion 6: without --monat the current month counts
test('budget checks the current month by default', () => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const expenses = tempJson('ausgaben.json', [
    { id: 1, date: `${month}-01`, amount: 20, description: 'Pizza', category: 'essen' },
  ]);
  const { out } = run(expenses, BUDGET);
  assert.ok(out.startsWith(`Budget ${month}\n`));
  assert.match(out, /^essen: 20,00 € von 15,00 € \(133 %\) – überschritten um 5,00 €$/m);
});

// Criterion 7: a missing or broken budget file is an error, not an empty report
test('budget fails without a budget file', () => {
  const { code, out, err } = run(FOUR, path.join(os.tmpdir(), 'gibt-es-nicht-budget.json'), '--monat', '2026-12');
  assert.strictEqual(code, 1);
  assert.strictEqual(out, '');
  assert.match(err, /^Fehler: Keine Budgetdatei gefunden: /);
});

test('budget rejects amounts that are not positive numbers', () => {
  const file = tempJson('budget.json', { essen: '200' });
  const { code, err } = run(FOUR, file, '--monat', '2026-12');
  assert.strictEqual(code, 1);
  assert.strictEqual(err, 'Fehler: Das Budget für "essen" muss eine Zahl größer als 0 sein.\n');
});

test('parseBudgets uses lower-case names and whole cents', () => {
  for (const amount of [0.001, 1.005, 1e20]) {
    assert.throws(() => parseBudgets({ essen: amount }), /Cent/);
  }
  assert.strictEqual(parseBudgets({ essen: 0.01 }).get('essen'), 1);
  const budgets = parseBudgets({ Freizeit: 15.5 });
  assert.deepStrictEqual([...budgets], [['freizeit', 1550]]);
});
