import { chmodSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const hookPath = resolve(root, '.githooks/pre-commit');

if (!existsSync(resolve(root, '.git')) && !existsSync(resolve(root, '.git/HEAD'))) {
  console.log('[git-hooks] No Git checkout detected; skipping hook installation.');
  process.exit(0);
}

try {
  chmodSync(hookPath, 0o755);
} catch (error) {
  console.error('[git-hooks] Could not make pre-commit hook executable:', error.message);
  process.exit(1);
}

const result = spawnSync('git', ['config', 'core.hooksPath', '.githooks'], {
  cwd: root,
  stdio: 'inherit',
});

if (result.status !== 0) {
  console.error('[git-hooks] Could not configure Git hooks path.');
  process.exit(result.status ?? 1);
}

console.log('[git-hooks] Installed: .githooks/pre-commit');
