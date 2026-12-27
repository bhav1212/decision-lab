import test from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../ideas/report-assistant/score.js';
import { questions } from '../ideas/report-assistant/files.js';

const night = questions.find(q => q.question.startsWith('How many riders'));

test('turns one answer into a row with and without checking', () => {
  const answers = { '4B-usual': [{ id: night.id, found: [1, 5, 7], reply: { found: true, answer: 'About 412 riders use it', report: 1 }, seconds: 9 }] };
  const rows = score([night], answers, []);
  assert.deepEqual(rows.map(r => [r.option, r.outcome]), [['search box', 'right'], ['4B', 'wrong'], ['4B, checked', 'wrong']]);
  const [, bare, source] = rows;
  assert.ok(Math.abs(bare.seconds - (9 + 5 * 60 / 238)) < .01, 'wait plus five words of reading');
  assert.deepEqual([bare.wait, bare.words], [9, 5]);
  assert.ok(source.seconds > bare.seconds + 25, 'opening the report takes longer');
  assert.ok(Math.abs(bare.cents - 9 * 14 / 3600) < .0001);
});

test('a correction overrules the pattern', () => {
  const answers = { '4B-perfect': [{ id: night.id, found: [19, 1, 5], reply: { found: true, answer: '412', report: 19 }, seconds: 9 }] };
  const rows = score([night], answers, [{ id: night.id, run: '4B-perfect', outcome: 'right', reason: 'test' }]);
  assert.equal(rows.find(r => r.option === '4B, perfect search').outcome, 'right');
});
