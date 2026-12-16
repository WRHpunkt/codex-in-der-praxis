const { loadExpenses, saveExpenses, loadBudgets } = require('./store');
const { byMonth, byCategory, byDateRange, newestFirst, oldestFirst, applyLimit, total, totalsByCategory, toCents } = require('./filter');
const { formatList, formatExpense, formatTotal, formatCategoryTotals, formatCsv, formatBudget } = require('./format');
const { parseBudgets, budgetStatus } = require('./budget');

const USAGE = [
  'Aufruf:',
  '  ausgaben list [--monat JJJJ-MM] [--von JJJJ-MM-TT] [--bis JJJJ-MM-TT] [--kategorie NAME] [--limit N]',
  '  ausgaben add <betrag> <beschreibung> [--kategorie NAME] [--datum JJJJ-MM-TT]',
  '  ausgaben summe [--monat JJJJ-MM] [--von JJJJ-MM-TT] [--bis JJJJ-MM-TT] [--kategorie NAME] [--nach-kategorie]',
  '  ausgaben export --csv [--monat JJJJ-MM] [--kategorie NAME]',
  '  ausgaben budget [--monat JJJJ-MM]',
];

function parseMonth(value) {
  if (!/^\d{4}-\d{2}$/.test(value || '')) {
    throw new Error(`--monat braucht die Form JJJJ-MM, bekommen: "${value}"`);
  }
  return value;
}

// Returns a parser for a date option such as --datum or --von.
function dateParser(option) {
  return (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) {
      throw new Error(`${option} braucht die Form JJJJ-MM-TT, bekommen: "${value}"`);
    }
    return value;
  };
}

function parseLimit(value) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error(`--limit braucht eine ganze Zahl ab 1, bekommen: "${value}"`);
  }
  return limit;
}

function parseCategory(value) {
  if (!value || value.startsWith('--')) {
    throw new Error('--kategorie braucht einen Namen.');
  }
  return value.toLowerCase();
}

// Accepts "12.50" and "12,50".
function parseAmount(value) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(String(value))) {
    throw new Error('Der Betrag braucht Ziffern und höchstens zwei Nachkommastellen.');
  }
  const text = String(value).replace(',', '.');
  const amount = Number(text);
  if (amount <= 0) {
    throw new Error(`Der Betrag muss eine Zahl größer als 0 sein, bekommen: "${value}"`);
  }
  // The cents come from the digits typed. The stored number must give back
  // exactly these cents: with Math.round(amount * 100), as chapter 5 counts,
  // and with toCents, which also rejects numbers that neighbouring cents share.
  const [whole, fraction = ''] = text.split('.');
  const typedCents = Number(whole + fraction.padEnd(2, '0'));
  let storedCents = null;
  try {
    storedCents = toCents(amount);
  } catch {
    // stays null
  }
  if (!Number.isSafeInteger(typedCents) || storedCents !== typedCents || Math.round(amount * 100) !== typedCents) {
    throw new Error(`Der Betrag ist für die Centprüfung bei der Eingabe zu groß: "${value}"`);
  }
  return amount;
}

// Reads the options a command allows; everything else is collected as words.
// Flags stand alone, all other options take the next argument as their value.
function parseOptions(args, allowed) {
  const parsers = {
    '--monat': parseMonth,
    '--kategorie': parseCategory,
    '--limit': parseLimit,
    '--datum': dateParser('--datum'),
    '--von': dateParser('--von'),
    '--bis': dateParser('--bis'),
  };
  const keys = { '--monat': 'month', '--kategorie': 'category', '--limit': 'limit', '--datum': 'date', '--von': 'from', '--bis': 'to' };
  const flags = { '--nach-kategorie': 'byCategory', '--csv': 'csv' };
  const options = { words: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      if (!allowed.includes(arg)) throw new Error(`Unbekannte Option: ${arg}`);
      if (flags[arg]) options[flags[arg]] = true;
      else options[keys[arg]] = parsers[arg](args[++i]);
    } else {
      options.words.push(arg);
    }
  }
  return options;
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function select(options) {
  if (options.from && options.to && options.from > options.to) {
    throw new Error(`--von ${options.from} liegt nach --bis ${options.to}.`);
  }
  const inRange = byDateRange(loadExpenses(), options.from, options.to);
  return byCategory(byMonth(inRange, options.month), options.category);
}

function runList(args, io) {
  const options = parseOptions(args, ['--monat', '--von', '--bis', '--kategorie', '--limit']);
  if (options.words.length > 0) throw new Error(`Unerwartete Angabe: ${options.words[0]}`);
  const expenses = applyLimit(newestFirst(select(options)), options.limit);
  formatList(expenses).forEach((line) => io.out(line));
}

function runAdd(args, io) {
  const options = parseOptions(args, ['--kategorie', '--datum']);
  const [amountText, ...words] = options.words;
  const amount = parseAmount(amountText);
  const description = words.join(' ').trim();
  if (!description) throw new Error('Bitte gib eine Beschreibung an.');
  const expenses = loadExpenses();
  const id = expenses.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  const expense = { id, date: options.date || today(), amount, description };
  if (options.category) expense.category = options.category;
  expenses.push(expense);
  saveExpenses(expenses);
  io.out(`Hinzugefügt: ${formatExpense(expense)}`);
}

function runSum(args, io) {
  const options = parseOptions(args, ['--monat', '--von', '--bis', '--kategorie', '--nach-kategorie']);
  if (options.words.length > 0) throw new Error(`Unerwartete Angabe: ${options.words[0]}`);
  const expenses = select(options);
  if (options.byCategory) {
    formatCategoryTotals(totalsByCategory(expenses), total(expenses)).forEach((line) => io.out(line));
  } else {
    io.out(formatTotal(total(expenses)));
  }
}

function runExport(args, io) {
  const options = parseOptions(args, ['--csv', '--monat', '--kategorie']);
  if (options.words.length > 0) throw new Error(`Unerwartete Angabe: ${options.words[0]}`);
  if (!options.csv) throw new Error('Bitte ein Format angeben: --csv');
  formatCsv(oldestFirst(select(options))).forEach((line) => io.out(line));
}

// Compares the month's spending per category with data/budget.json.
// Without --monat it checks the current month.
function runBudget(args, io) {
  const options = parseOptions(args, ['--monat']);
  if (options.words.length > 0) throw new Error(`Unerwartete Angabe: ${options.words[0]}`);
  const month = options.month || today().slice(0, 7);
  const { raw, sources } = loadBudgets();
  const budgets = parseBudgets(raw, sources);
  const rows = budgetStatus(byMonth(loadExpenses(), month), budgets);
  formatBudget(month, rows).forEach((line) => io.out(line));
}

const COMMANDS = { list: runList, add: runAdd, summe: runSum, export: runExport, budget: runBudget };

function main(argv, io) {
  const [command, ...rest] = argv;
  const run = COMMANDS[command];
  if (!run) {
    USAGE.forEach((line) => io.err(line));
    return 1;
  }
  try {
    run(rest, io);
    return 0;
  } catch (error) {
    io.err(`Fehler: ${error.message}`);
    return 1;
  }
}

module.exports = { main, parseOptions, parseAmount, parseLimit };
