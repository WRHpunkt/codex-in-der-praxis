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

test('list --von --bis keeps both end days', () => {
  const { code, out } = run('list', '--von', '2026-12-02', '--bis', '2026-12-09');
  assert.strictEqual(code, 0);
  assert.strictEqual(out, '#8 2026-12-09 4,25 € Briefmarken (sonstiges)\n#5 2026-12-02 12,50 € Bäcker (essen)\n');
});

test('summe --von without --bis counts everything from that day on', () => {
  assert.strictEqual(run('summe', '--von', '2026-12-01').out, 'Summe: 20,50 €\n');
});

test('summe --bis without --von counts everything up to that day', () => {
  assert.strictEqual(run('summe', '--bis', '2026-11-30').out, 'Summe: 30,00 €\n');
});

test('--von and --bis combine with --kategorie', () => {
  assert.strictEqual(run('summe', '--kategorie', 'essen', '--von', '2026-12-05').out, 'Summe: 3,75 €\n');
});

test('--von after --bis fails', () => {
  const { code, err } = run('list', '--von', '2026-12-10', '--bis', '2026-12-01');
  assert.strictEqual(code, 1);
  assert.strictEqual(err, 'Fehler: --von 2026-12-10 liegt nach --bis 2026-12-01.\n');
});

test('--von needs a full date', () => {
  const { code, err } = run('summe', '--von', '2026-12');
  assert.strictEqual(code, 1);
  assert.strictEqual(err, 'Fehler: --von braucht die Form JJJJ-MM-TT, bekommen: "2026-12"\n');
});
