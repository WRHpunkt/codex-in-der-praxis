const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { total } = require('../src/filter');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'cent-amounts.json');

function run(...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    env: { ...process.env, AUSGABEN_FILE: FIXTURE },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

test('total adds cent amounts exactly', () => {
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
