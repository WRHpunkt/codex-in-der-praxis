const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'four-expenses.json');

function run(...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    env: { ...process.env, AUSGABEN_FILE: FIXTURE },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

test('list shows the newest expense first', () => {
  const { code, out } = run('list');
  assert.strictEqual(code, 0);
  assert.strictEqual(out.split('\n')[0], '#11 2026-12-11 3,75 € Kaffee (essen)');
  assert.strictEqual(out.trim().split('\n').length, 4);
});

test('list --monat keeps only that month', () => {
  const { out } = run('list', '--monat', '2026-11');
  assert.strictEqual(out, '#3 2026-11-28 30,00 € Tanken (auto)\n');
});

test('list normalizes --kategorie before filtering and applying --limit', () => {
  const lower = run('list', '--kategorie', 'essen');
  const mixed = run('list', '--kategorie', 'Essen');
  assert.strictEqual(lower.code, 0);
  assert.deepStrictEqual(mixed, lower);
  assert.deepStrictEqual(lower.out.trim().split('\n').map(line => line.split(' ')[0]), ['#11', '#5']);
  const { out } = run('list', '--kategorie', 'essen', '--limit', '1');
  assert.strictEqual(out, '#11 2026-12-11 3,75 € Kaffee (essen)\n');
});

test('summe adds up a month', () => {
  const { out } = run('summe', '--monat', '2026-12');
  assert.strictEqual(out, 'Summe: 20,50 €\n');
});

test('an unknown option is an error', () => {
  const { code, err } = run('list', '--bogus');
  assert.strictEqual(code, 1);
  assert.match(err, /Unbekannte Option: --bogus/);
});
