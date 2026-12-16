const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseBudgets } = require('../src/budget');
const { numberSources } = require('../src/store');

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

  // The largest safe amount keeps its original digits from the file.
  // Written by hand, because JSON.stringify would round the number first.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ausgaben-budget-'));
  const largest = path.join(dir, 'budget.json');
  fs.writeFileSync(largest, '{"essen": 90071992547409.91, "auto": 40000000000000.02}');
  const big = run(FOUR, largest, '--monat', '2026-12');
  assert.strictEqual(big.code, 0);
  assert.match(big.out, /^auto: 0,00 € von 40000000000000,02 € \(0 %\)$/m);
  assert.match(big.out, /^essen: 16,25 € von 90071992547409,91 € \(0 %\)$/m);
});

// Regression: a very large expense that exactly reaches its budget is not an
// overrun. amount * 100 alone would count 40000000000000.03 € here.
test('budget counts very large expenses to the cent', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ausgaben-budget-'));
  const expenses = path.join(dir, 'ausgaben.json');
  const budgets = path.join(dir, 'budget.json');
  fs.writeFileSync(expenses, '[{"id": 1, "date": "2026-12-01", "amount": 40000000000000.02, "description": "Test", "category": "essen"}]');
  fs.writeFileSync(budgets, '{"essen": 40000000000000.02}');
  const { code, out } = run(expenses, budgets, '--monat', '2026-12');
  assert.strictEqual(code, 0);
  assert.strictEqual(
    out,
    ['Budget 2026-12', 'essen: 40000000000000,02 € von 40000000000000,02 € (100 %)', 'Alle Kategorien im Budget.', ''].join('\n')
  );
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

  // One cent above Number.MAX_SAFE_INTEGER cents is an error, not a rounded budget.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ausgaben-budget-'));
  const tooBig = path.join(dir, 'budget.json');
  fs.writeFileSync(tooBig, '{"essen": 90071992547409.92}');
  const big = run(FOUR, tooBig, '--monat', '2026-12');
  assert.strictEqual(big.code, 1);
  assert.strictEqual(big.out, '');
  assert.strictEqual(big.err, 'Fehler: Das Budget muss in ganzen Cent darstellbar sein.\n');
});

test('parseBudgets uses lower-case names and whole cents', () => {
  for (const amount of [0.001, 1.005, 1e20]) {
    assert.throws(() => parseBudgets({ essen: amount }), /Cent/);
  }
  assert.strictEqual(parseBudgets({ essen: 0.01 }).get('essen'), 1);
  const budgets = parseBudgets({ Freizeit: 15.5 });
  assert.deepStrictEqual([...budgets], [['freizeit', 1550]]);

  // Exact decimal digits instead of amount * 100.
  assert.strictEqual(parseBudgets({ essen: 40000000000000.02 }).get('essen'), 4000000000000002);
  assert.strictEqual(parseBudgets({ essen: 1e2 }).get('essen'), 10000);

  // Above 2^46 several cent values share one JS number. Without the
  // original digits that is an error, not a silently rounded budget.
  for (const amount of [90071992547409.91, 90071992547409.92]) {
    assert.throws(() => parseBudgets({ essen: amount }), /Cent/);
  }

  // With the digits from the budget file the limits are exact.
  const parseText = (text) => parseBudgets(JSON.parse(text), numberSources(text));
  assert.strictEqual(parseText('{"essen": 90071992547409.91}').get('essen'), 9007199254740991);
  assert.strictEqual(parseText('{"essen": 90071992547409.9}').get('essen'), 9007199254740990);
  assert.strictEqual(parseText('{"essen": 9007199254740991e-2}').get('essen'), 9007199254740991);
  assert.strictEqual(parseText('{"Essen": 1.50, "essen\\"x": 2}').get('essen'), 150);
  for (const text of ['{"essen": 90071992547409.92}', '{"essen": 1.005}', '{"essen": 0.001}']) {
    assert.throws(() => parseText(text), /Cent/);
  }
  assert.throws(() => parseText('{"essen": "200"}'), /Zahl größer als 0/);
});

test('budget refuses an unsafe category total even for valid individual amounts', () => {
  const amounts = [40000000000000.01, 40000000000000.01, 20000000000000.01];
  const file = tempJson('expenses.json', amounts.map((amount, i) => ({
    id: i + 1, date: '2026-12-01', description: 'Test', category: 'essen', amount,
  })));
  const { code, out, err } = run(file, BUDGET, '--monat', '2026-12');
  assert.strictEqual(code, 1);
  assert.strictEqual(out, '');
  assert.match(err, /Summe.*centgenau/);
});
