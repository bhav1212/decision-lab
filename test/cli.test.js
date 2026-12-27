import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = new URL('../src/cli.js', import.meta.url).pathname;
function run(rows, bar = { right: 70, wrong: 5, saves: 20, cents: 1 }) {
  const dir = mkdtempSync(join(tmpdir(), 'idea-'));
  writeFileSync(join(dir, 'idea.json'), JSON.stringify({ idea: 'Sort the post with AI', today: 'rules', plan: 'small', options: { small: [], big: ['a bigger model'] }, bar }));
  writeFileSync(join(dir, 'results.csv'), 'item,option,outcome,seconds,cents\n' + rows.join('\n'));
  return spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
}
const rows = (option, outcome, seconds, cents) => ['a', 'b'].map(item => [item, option, outcome, seconds, cents].join());

test('prints a brief and exits with 2 for revise', () => {
  const out = run([...rows('rules', 'right', 60, 0), ...rows('small', 'wrong', 10, .1), ...rows('big', 'right', 30, .5)]);
  assert.equal(out.status, 2, out.stderr);
  assert.match(out.stdout, /^REVISE: a bigger model\n/);
  assert.match(out.stdout, /Sort the post with AI/);
  assert.match(out.stdout, /small.*100.*0/);
  assert.match(out.stdout, /too few right answers and too many wrong ones/);
});
test('exits with 0 for go and 3 for stop', () => {
  assert.equal(run([...rows('rules', 'right', 60, 0), ...rows('small', 'right', 10, .1), ...rows('big', 'right', 30, .5)]).status, 0);
  assert.equal(run([...rows('rules', 'right', 60, 0), ...rows('small', 'wrong', 10, .1), ...rows('big', 'none', 30, .5)]).status, 3);
});
test('explains a missing file and a number that is not one', () => {
  const none = spawnSync(process.execPath, [cli, '/nowhere'], { encoding: 'utf8' });
  assert.equal(none.status, 1);
  assert.match(none.stderr, /idea\.json/);
  const bad = run([...rows('rules', 'right', 'fast', 0), ...rows('small', 'right', 10, .1), ...rows('big', 'right', 30, .5)]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /"fast".*seconds/);
});
