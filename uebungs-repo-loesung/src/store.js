const fs = require('node:fs');
const path = require('node:path');

// Which file holds the expenses: AUSGABEN_FILE wins, otherwise data/ausgaben.json.
function dataFile() {
  return process.env.AUSGABEN_FILE || path.join(__dirname, '..', 'data', 'ausgaben.json');
}

function loadExpenses(file = dataFile()) {
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function saveExpenses(expenses, file = dataFile()) {
  fs.writeFileSync(file, JSON.stringify(expenses, null, 2) + '\n');
}

// Which file holds the monthly budgets: AUSGABEN_BUDGET_FILE wins,
// otherwise data/budget.json. The user writes this file by hand.
function budgetFile() {
  return process.env.AUSGABEN_BUDGET_FILE || path.join(__dirname, '..', 'data', 'budget.json');
}

function loadBudgets(file = budgetFile()) {
  if (!fs.existsSync(file)) {
    throw new Error(`Keine Budgetdatei gefunden: ${file}. Lege sie an, zum Beispiel mit {"essen": 200}.`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

module.exports = { dataFile, loadExpenses, saveExpenses, budgetFile, loadBudgets };
