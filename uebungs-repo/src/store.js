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

module.exports = { dataFile, loadExpenses, saveExpenses };
