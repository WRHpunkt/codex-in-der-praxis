#!/usr/bin/env node
// Check protected paths and tests once. A repeated stop skips both checks.
// Exit 2 sends Codex back to work; the text on stderr becomes its next prompt.
const { spawnSync } = require('node:child_process');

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
  // Avoid an endless loop. The final state is still unverified.
  if (event.stop_hook_active === true) process.exit(0);

  const cwd = event.cwd || process.cwd();
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' });
  const root = top.status === 0 ? top.stdout.trim() : cwd;
  const problems = [];

  // Compare the tracked working tree with HEAD, allowing new fixtures.
  const diff = spawnSync('git', ['diff', '--exit-code', '--no-renames',
    '--diff-filter=MDTUXB', 'HEAD', '--', 'data', 'tests/fixtures'],
    { cwd: root, encoding: 'utf8' });
  const data = spawnSync('git', ['status', '--porcelain', '--untracked-files=all',
    '--', 'data'], { cwd: root, encoding: 'utf8' });
  if (diff.status !== 0 || data.status !== 0 || data.stdout.trim()) {
    problems.push('Check data/ and existing fixtures. Inspect git status and git diff HEAD before continuing.');
  }

  const tests = spawnSync(process.execPath, ['--test'], { cwd: root, encoding: 'utf8' });
  if (tests.status !== 0) {
    problems.push('The tests fail. Fix them before you finish:\n' + (tests.stdout || '') + (tests.stderr || ''));
  }

  if (problems.length === 0) process.exit(0);
  process.stderr.write(problems.join('\n\n') + '\n');
  process.exit(2);
});
