# Commands
- Run all tests: npm test
- Run one test file: node --test tests/filter.test.js
- Try the program on a fixture: AUSGABEN_FILE=tests/fixtures/four-expenses.json node bin/ausgaben.js list

# Conventions
- Code, comments and test names are English; program output, options and error messages are German.
- Add amounts in whole cents (see total in src/filter.js); never add euro amounts as plain numbers.
- Every new option gets a test in tests/.
- The output of existing commands must not change when a new option is added.

# Gotchas
- data/ holds real personal data (ausgaben.json, budget.json). Never use it in tests; use fixtures with AUSGABEN_FILE and AUSGABEN_BUDGET_FILE.
- Never edit existing files in tests/fixtures/; other tests depend on them. Add a new fixture instead.
- You cannot write to .git. Do not try to commit; list the files the user should commit.

# Done means
- npm test passes. Report the command and the number of tests.

## Code Review Rules
- Flag sums of euro amounts that are not computed in whole cents. Safe path: Math.round(amount * 100) per expense, divide by 100 once at the end.
- Flag changes to the output of existing commands. scripts/ and other users' scripts parse it; new output belongs behind a new option.
