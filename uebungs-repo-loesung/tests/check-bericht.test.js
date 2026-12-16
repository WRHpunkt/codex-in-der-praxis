const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'check-bericht.js');
const DATA = path.join(__dirname, 'fixtures', 'four-expenses.json');
const REPORT = path.join(__dirname, 'fixtures', 'bericht-2026-12.json');

function check(file, month = '2026-12') {
  const result = spawnSync(process.execPath, [SCRIPT, file, month], {
    env: { ...process.env, AUSGABEN_FILE: DATA },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

test('check-bericht accepts a report that matches the data', () => {
  const { code, out } = check(REPORT);
  assert.strictEqual(code, 0);
  assert.strictEqual(out, 'Bericht 2026-12 stimmt mit den Daten überein.\n');
});

test('check-bericht reports a wrong total and a made-up category', () => {
  const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  report.summe_cent = 2000;
  report.kategorien.push({ kategorie: 'auto', summe_cent: 0 });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bericht-')), 'bericht.json');
  fs.writeFileSync(file, JSON.stringify(report));
  const { code, err } = check(file);
  assert.strictEqual(code, 1);
  assert.strictEqual(err, 'Abweichung: summe_cent: 2000, erwartet 2050\nAbweichung: kategorie auto: gibt es in diesem Monat nicht\n');
});

function altered(change) {
  const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  change(report);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bericht-'));
  const file = path.join(dir, 'probe.json');
  fs.writeFileSync(file, JSON.stringify(report));
  try { return check(file); }
  finally { fs.unlinkSync(file); fs.rmdirSync(dir); }
}

test('rejects duplicate categories even when sums match', () => {
  const result = altered(r => r.kategorien.unshift(r.kategorien[0]));
  assert.strictEqual(result.code, 1);
  assert.match(result.err, /Kategorie doppelt/);
});
test('checks the requested month independently of the report', () => {
  const result = check(REPORT, '2026-11');
  assert.strictEqual(result.code, 1);
  assert.match(result.err, /erwartet 2026-11/);
});
test('a correct amount with the wrong expense ID is rejected', () => {
  const result = altered(r => { r.groesste_ausgabe.id = 8; });
  assert.strictEqual(result.code, 1);
  assert.match(result.err, /ID oder Beschreibung/);
});

test('check-bericht rejects an unsafe overall total across safe categories', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bericht-'));
  const file = path.join(dir, 'expenses.json');
  const amounts = [40000000000000.01, 40000000000000.01, 20000000000000.01];
  fs.writeFileSync(file, JSON.stringify(amounts.map((amount, i) => ({
    id: i + 1, date: '2026-12-01', description: 'Test', category: 'gruppe' + i, amount,
  }))));
  const result = spawnSync(process.execPath, [SCRIPT, REPORT, '2026-12'], {
    env: { ...process.env, AUSGABEN_FILE: file }, encoding: 'utf8',
  });
  assert.strictEqual(result.status, 1);
  assert.strictEqual(result.stdout, '');
  assert.match(result.stderr, /Summe.*centgenau/);
  assert.doesNotMatch(result.stderr, /at expectedReport/);
});
