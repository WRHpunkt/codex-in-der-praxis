const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { total, toCents } = require('../src/filter');
const { formatCsv } = require('../src/format');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'cent-amounts.json');

function run(...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    env: { ...process.env, AUSGABEN_FILE: FIXTURE },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

test('parseAmount accepts whole cents and total adds them exactly', () => {
  const { parseAmount } = require('../src/cli');
  for (const value of ['1,005', '0.001', '0', '10000000000000000000']) {
    assert.throws(() => parseAmount(value));
  }
  assert.strictEqual(parseAmount('0,01'), 0.01);
  assert.strictEqual(parseAmount('1.50'), 1.5);
  assert.strictEqual(total([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
});

test('summe shows cent amounts with two decimals', () => {
  const { out } = run('summe', '--kategorie', 'essen');
  assert.strictEqual(out, 'Summe: 6,20 €\n');
});

test('summe --nach-kategorie adds cent amounts exactly', () => {
  const { out } = run('summe', '--nach-kategorie');
  assert.strictEqual(out, 'essen: 6,20 €\nlesen: 0,20 €\nsonstiges: 0,10 €\nSumme: 6,50 €\n');
});

// Regression: amount * 100 is a cent off for some very large amounts
// (40000000000000.02 * 100 rounds to 4000000000000003).
test('very large amounts are counted to the cent or rejected', () => {
  const { parseAmount } = require('../src/cli');
  assert.strictEqual(toCents(0.29), 29);
  assert.strictEqual(toCents(40000000000000.02), 4000000000000002);
  assert.throws(() => toCents(0.004), /nicht centgenau/);
  assert.strictEqual(parseAmount('40000000000000,01'), 40000000000000.01);
  assert.throws(() => parseAmount('40000000000000,02'), /zu groß/);
  // Above about 70 trillion euros, neighbouring cents share one number.
  assert.throws(() => parseAmount('80000000000000.01'), /zu groß/);
  assert.throws(() => parseAmount('90071992547409.91'), /zu groß/);
  assert.strictEqual(total([{ amount: 40000000000000.02 }]), 40000000000000.02);
  assert.throws(() => total([{ amount: 40000000000000.02 }, { amount: 40000000000000.02 }]), /zu groß/);
  assert.deepStrictEqual(formatCsv([{ id: 1, date: '2026-12-01', amount: 40000000000000.02, description: 'Test' }]), [
    'id;datum;betrag;beschreibung;kategorie',
    '1;2026-12-01;40000000000000,02;Test;sonstiges',
  ]);
});
