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

module.exports = { formatAmount, formatExpense, formatList, formatTotal };
