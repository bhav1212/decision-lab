import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;

test('the README shows what the example prints', () => {
  const { stdout } = spawnSync(process.execPath, ['src/cli.js', 'ideas/report-assistant'], { cwd: root, encoding: 'utf8' });
  assert.ok(readFileSync(root + 'README.md', 'utf8').includes('```text\n' + stdout + '```'));
});
