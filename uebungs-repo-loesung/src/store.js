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

// Finds the original digits of every number directly inside the top-level
// object, e.g. '{"essen": 40000000000000.02}' -> Map { "essen" => "40000000000000.02" }.
// JSON.parse would round them to the nearest double first, and Node 20 has
// no way to get the source text from JSON.parse. Only call this on text
// that JSON.parse has accepted. A later duplicate key wins, as in JSON.parse.
function numberSources(text) {
  const sources = new Map();
  let depth = 0;
  let key = null;
  let afterColon = false;
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]:,]|[^\s"{}[\]:,]+/g)) {
    if (depth === 1 && afterColon && /^-?\d/.test(token)) sources.set(key, token);
    if (depth === 1 && !afterColon && token.startsWith('"')) key = JSON.parse(token);
    afterColon = depth === 1 && token === ':';
    if (token === '{' || token === '[') depth += 1;
    if (token === '}' || token === ']') depth -= 1;
  }
  return sources;
}

// Returns the parsed budget file and the original digits of its amounts.
function loadBudgets(file = budgetFile()) {
  if (!fs.existsSync(file)) {
    throw new Error(`Keine Budgetdatei gefunden: ${file}. Lege sie an, zum Beispiel mit {"essen": 200}.`);
  }
  const text = fs.readFileSync(file, 'utf8');
  const raw = JSON.parse(text);
  return { raw, sources: numberSources(text) };
}

module.exports = { dataFile, loadExpenses, saveExpenses, budgetFile, numberSources, loadBudgets };
