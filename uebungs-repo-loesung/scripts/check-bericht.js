#!/usr/bin/env node
// Checks the numbers in a JSON monthly report against the program's own data.
// Usage: node scripts/check-bericht.js berichte/2026-12.json 2026-12
const fs = require('node:fs');
const { loadExpenses } = require('../src/store');
const { byMonth, totalsByCategory, toCents, totalCents } = require('../src/filter');

function expectedReport(month) {
  const expenses = byMonth(loadExpenses(), month);
  const largest = expenses.reduce((max, e) => (!max || toCents(e.amount) > toCents(max.amount) ? e : max), null);
  return {
    candidates: expenses.filter(e => toCents(e.amount) === toCents(largest.amount)),
    anzahl: expenses.length,
    summe_cent: totalCents(expenses),
    kategorien: totalsByCategory(expenses).map((row) => ({ kategorie: row.category, summe_cent: toCents(row.total) })),
    groesste_ausgabe: largest && { id: largest.id, betrag_cent: toCents(largest.amount) },
  };
}

function compare(report, expected) {
  const problems = [];
  if (report.anzahl !== expected.anzahl) problems.push(`anzahl: ${report.anzahl}, erwartet ${expected.anzahl}`);
  if (report.summe_cent !== expected.summe_cent) problems.push(`summe_cent: ${report.summe_cent}, erwartet ${expected.summe_cent}`);
  const seen = new Set();
  for (const k of report.kategorien) {
    if (seen.has(k.kategorie)) problems.push(`Kategorie doppelt: ${k.kategorie}`);
    seen.add(k.kategorie);
  }
  if (report.kategorien.some((k, i, rows) => i > 0 && k.summe_cent > rows[i - 1].summe_cent)) {
    problems.push('Kategorien nicht nach Summe absteigend sortiert');
  }
  const byName = new Map(report.kategorien.map((k) => [k.kategorie, k.summe_cent]));
  for (const k of expected.kategorien) {
    if (byName.get(k.kategorie) !== k.summe_cent) {
      problems.push(`kategorie ${k.kategorie}: ${byName.get(k.kategorie)}, erwartet ${k.summe_cent}`);
    }
    byName.delete(k.kategorie);
  }
  for (const name of byName.keys()) problems.push(`kategorie ${name}: gibt es in diesem Monat nicht`);
  const largest = expected.groesste_ausgabe;
  if (!largest) problems.push('Für diesen Monat gibt es keine Ausgaben');
  if (largest && !expected.candidates.some(e => e.id === report.groesste_ausgabe.id &&
      e.description === report.groesste_ausgabe.beschreibung)) {
    problems.push('ID oder Beschreibung der größten Ausgabe stimmt nicht');
  }
  if (largest && report.groesste_ausgabe.betrag_cent !== largest.betrag_cent) {
    problems.push(`groesste_ausgabe: ${report.groesste_ausgabe.betrag_cent} Cent, erwartet ${largest.betrag_cent}`);
  }
  return problems;
}

function main(file, requestedMonth) {
  if (!file) {
    console.error('Aufruf: node scripts/check-bericht.js <bericht.json> [JJJJ-MM]');
    return 1;
  }
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (requestedMonth && report.monat !== requestedMonth) {
    console.error(`Abweichung: Monat ${report.monat}, erwartet ${requestedMonth}`);
    return 1;
  }
  const expected = expectedReport(report.monat);
  const problems = compare(report, expected);
  if (problems.length > 0) {
    problems.forEach((p) => console.error(`Abweichung: ${p}`));
    return 1;
  }
  console.log(`Bericht ${report.monat} stimmt mit den Daten überein.`);
  return 0;
}

try {
  process.exitCode = main(process.argv[2], process.argv[3]);
} catch (error) {
  console.error('Abweichung: ' + error.message);
  process.exitCode = 1;
}
