#!/usr/bin/env node
// PreToolUse hook for file edits (apply_patch).
// Blocks any change in data/ and changes to existing files in tests/fixtures/.
// New fixture files may still be added.
// Exit 2 blocks the edit; the text on stderr goes back to Codex.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function repoRoot(cwd) {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' }).trim();
  } catch {
    return cwd;
  }
}

// Collects every file a patch touches, e.g. "*** Update File: src/cli.js".
function touchedFiles(patch) {
  const files = [];
  const re = /^\*\*\* (Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/gm;
  for (const m of patch.matchAll(re)) {
    if (m[3]) files.push({ action: 'Add', file: m[3].trim() });
    else files.push({ action: m[1], file: m[2].trim() });
  }
  return files;
}

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let event;
  try {
    event = JSON.parse(input);
    if (!event || typeof event !== 'object' || Array.isArray(event)) throw Error();
  } catch {
    process.stderr.write('Invalid hook input. Check the event before continuing.\n');
    process.exit(2);
  }
  function invalid() {
    process.stderr.write('Invalid hook input. Check the event before continuing.\n');
    process.exit(2);
  }
  const valid = value => typeof value === 'string' && value.trim() && !value.includes('\0');
  if (event.cwd !== undefined && (!valid(event.cwd) || !path.isAbsolute(event.cwd))) invalid();
  const cwd = event.cwd || process.cwd();
  const root = repoRoot(cwd);
  const patch = event.tool_input?.command;
  if (!valid(patch)) invalid();
  const files = touchedFiles(patch);
  if (!files.length || files.some(item => !valid(item.file))) invalid();

  for (const { action, file } of files) {
    const rel = path.relative(root, path.resolve(cwd, file)).split(path.sep).join('/');
    const key = rel.toLowerCase();
    if (key.startsWith('data/')) {
      process.stderr.write(
        `Blocked: ${rel} holds real personal data. Use a copy and point AUSGABEN_FILE (expenses) or AUSGABEN_BUDGET_FILE (budgets) at it.\n`
      );
      process.exit(2);
    }
    if (key.startsWith('tests/fixtures/')) {
      if (action === 'Add') {
        try {
          const target = path.resolve(cwd, file);
          if (!fs.lstatSync(target, { throwIfNoEntry: false })) continue;
        } catch {
          invalid();
        }
      }
      process.stderr.write(
        `Blocked: ${rel} is an existing fixture that other tests depend on. Add a new fixture file instead.\n`
      );
      process.exit(2);
    }
  }
  process.exit(0);
});
