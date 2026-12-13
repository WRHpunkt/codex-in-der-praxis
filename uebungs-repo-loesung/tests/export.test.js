const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BIN = path.join(__dirname, '..', 'bin', 'ausgaben.js');

function run(fixture, ...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    env: { ...process.env, AUSGABEN_FILE: path.join(__dirname, 'fixtures', fixture) },
    encoding: 'utf8',
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

test('export --csv prints a header and all expenses, oldest first', () => {
  const { code, out } = run('four-expenses.json', 'export', '--csv');
  assert.strictEqual(code, 0);
  assert.strictEqual(
    out,
    [
      'id;datum;betrag;beschreibung;kategorie',
      '3;2026-11-28;30,00;Tanken;auto',
      '5;2026-12-02;12,50;Bäcker;essen',
      '8;2026-12-09;4,25;Briefmarken;sonstiges',
      '11;2026-12-11;3,75;Kaffee;essen',
      '',
    ].join('\n')
  );
});

test('export --csv honours --monat and --kategorie', () => {
  const { out } = run('four-expenses.json', 'export', '--csv', '--monat', '2026-12', '--kategorie', 'essen');
  assert.strictEqual(out, 'id;datum;betrag;beschreibung;kategorie\n5;2026-12-02;12,50;Bäcker;essen\n11;2026-12-11;3,75;Kaffee;essen\n');
});

test('export --csv quotes fields with ";" or quotes', () => {
  const { out } = run('csv-special.json', 'export', '--csv');
  const lines = out.trim().split('\n');
  assert.strictEqual(lines[1], '1;2027-02-01;18,90;"Pizza; Getränke";essen');
  assert.strictEqual(lines[2], '2;2027-02-03;24,00;"Buch ""Codex""";sonstiges');
});

test('export --csv with no matching expenses prints only the header', () => {
  const { code, out } = run('four-expenses.json', 'export', '--csv', '--monat', '2025-01');
  assert.strictEqual(code, 0);
  assert.strictEqual(out, 'id;datum;betrag;beschreibung;kategorie\n');
});

test('export without --csv fails with a hint', () => {
  const { code, err } = run('four-expenses.json', 'export');
  assert.strictEqual(code, 1);
  assert.strictEqual(err, 'Fehler: Bitte ein Format angeben: --csv\n');
});
