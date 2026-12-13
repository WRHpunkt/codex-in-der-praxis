const { loadExpenses, saveExpenses } = require('./store');
const { byMonth, byCategory, newestFirst, applyLimit, total } = require('./filter');
const { formatList, formatExpense, formatTotal } = require('./format');

const USAGE = [
  'Aufruf:',
  '  ausgaben list [--monat JJJJ-MM] [--kategorie NAME] [--limit N]',
  '  ausgaben add <betrag> <beschreibung> [--kategorie NAME] [--datum JJJJ-MM-TT]',
  '  ausgaben summe [--monat JJJJ-MM] [--kategorie NAME]',
];

function parseMonth(value) {
  if (!/^\d{4}-\d{2}$/.test(value || '')) {
    throw new Error(`--monat braucht die Form JJJJ-MM, bekommen: "${value}"`);
  }
  return value;
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) {
    throw new Error(`--datum braucht die Form JJJJ-MM-TT, bekommen: "${value}"`);
  }
  return value;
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
  const amount = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Der Betrag muss eine Zahl größer als 0 sein, bekommen: "${value}"`);
  }
  return amount;
}

// Reads the options a command allows; everything else is collected as words.
function parseOptions(args, allowed) {
  const parsers = { '--monat': parseMonth, '--kategorie': parseCategory, '--limit': parseLimit, '--datum': parseDate };
  const keys = { '--monat': 'month', '--kategorie': 'category', '--limit': 'limit', '--datum': 'date' };
  const options = { words: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      if (!allowed.includes(arg)) throw new Error(`Unbekannte Option: ${arg}`);
      options[keys[arg]] = parsers[arg](args[++i]);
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
  return byCategory(byMonth(loadExpenses(), options.month), options.category);
}

function runList(args, io) {
  const options = parseOptions(args, ['--monat', '--kategorie', '--limit']);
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
  const options = parseOptions(args, ['--monat', '--kategorie']);
  if (options.words.length > 0) throw new Error(`Unerwartete Angabe: ${options.words[0]}`);
  io.out(formatTotal(total(select(options))));
}

const COMMANDS = { list: runList, add: runAdd, summe: runSum };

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
