// Turns expenses and amounts into the lines the program prints.
const { categoryOf } = require('./filter');

// German style: 12.5 becomes "12,50 €".
function formatAmount(amount) {
  const [euros, cents = ''] = String(amount).split('.');
  return `${euros},${cents.padEnd(2, '0')} €`;
}

function formatExpense(expense) {
  return `#${expense.id} ${expense.date} ${formatAmount(expense.amount)} ${expense.description} (${categoryOf(expense)})`;
}

function formatList(expenses) {
  if (expenses.length === 0) return ['Keine Ausgaben.'];
  return expenses.map(formatExpense);
}

function formatTotal(amount) {
  return `Summe: ${formatAmount(amount)}`;
}

// One line per category, then the overall total.
function formatCategoryTotals(rows, sum) {
  if (rows.length === 0) return ['Keine Ausgaben.'];
  return rows.map((row) => `${row.category}: ${formatAmount(row.total)}`).concat(formatTotal(sum));
}

// CSV for spreadsheets with German settings: ";" between fields,
// decimal comma, no currency sign. Amounts are rounded to whole cents.
const CSV_HEADER = 'id;datum;betrag;beschreibung;kategorie';

function csvAmount(amount) {
  const cents = Math.round(amount * 100);
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}

// Quotes a field that contains ";", a quote or a line break.
function csvField(value) {
  const text = String(value);
  if (!/[;"\n]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

function formatCsv(expenses) {
  const rows = expenses.map((e) =>
    [e.id, e.date, csvAmount(e.amount), e.description, categoryOf(e)].map(csvField).join(';')
  );
  return [CSV_HEADER].concat(rows);
}

// One line per category for "budget", then a short verdict.
function formatBudget(month, rows) {
  const lines = [`Budget ${month}`];
  let over = 0;
  for (const row of rows) {
    const spent = formatAmount(row.spentCents / 100);
    if (row.budgetCents === null) {
      lines.push(`${row.category}: ${spent} (kein Budget)`);
      continue;
    }
    const percent = Math.floor((row.spentCents * 100) / row.budgetCents);
    let line = `${row.category}: ${spent} von ${formatAmount(row.budgetCents / 100)} (${percent} %)`;
    if (row.spentCents > row.budgetCents) {
      over += 1;
      line += ` – überschritten um ${formatAmount((row.spentCents - row.budgetCents) / 100)}`;
    }
    lines.push(line);
  }
  if (over === 0) lines.push('Alle Kategorien im Budget.');
  else lines.push(`Warnung: ${over} ${over === 1 ? 'Kategorie' : 'Kategorien'} über dem Budget.`);
  return lines;
}

module.exports = { formatAmount, formatExpense, formatList, formatTotal, formatCategoryTotals, formatCsv, formatBudget };
