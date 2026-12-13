Review this pull request against its base branch. Read AGENTS.md first.

Report only problems that matter:
- behaviour that breaks existing commands or changes their output
- amounts added as floats instead of whole cents
- new options without a test in tests/
- tests that use data/ausgaben.json or change existing fixtures

For each finding give file, line and one sentence on why it matters, most important first.
If you find nothing that matters, say so in one sentence. Write the review in German.
Do not change any files.
