import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, measure } from '../src/decide.js';

// `right`, `wrong` out of 100 items; the rest found nothing.
const option = (name, right, wrong, seconds, cents = 0) => Array.from({ length: 100 }, (_, i) => ({
  item: 'q' + i, option: name, outcome: i < right ? 'right' : i < right + wrong ? 'wrong' : 'none', seconds, cents,
}));
const idea = {
  today: 'search', plan: 'ai',
  options: { ai: [], checked: ['check'], both: ['check', 'better search'] },
  bar: { right: 70, wrong: 5, saves: 20, cents: 1 },
};
const search = option('search', 80, 2, 60);

test('measures rates per 100 and averages', () => {
  const rows = [
    { outcome: 'right', seconds: 10, cents: 1 }, { outcome: 'right', seconds: 20, cents: 3 },
    { outcome: 'wrong', seconds: 30, cents: 2 }, { outcome: 'none', seconds: 0, cents: 2 },
  ];
  assert.deepEqual(measure(rows), { right: 50, wrong: 25, none: 25, seconds: 15, cents: 2 });
});

test('go: the plan clears every part of the bar', () => {
  const d = decide(idea, [...search, ...option('ai', 70, 5, 40, 1), ...option('checked', 90, 0, 10), ...option('both', 90, 0, 10)]);
  assert.equal(d.verdict, 'go');
  assert.equal(d.option, 'ai');
  assert.deepEqual(d.changes, []);
  assert.deepEqual(d.failed, []);
});

test('revise: names the passing option with the fewest changes, and what failed in the plan', () => {
  const d = decide(idea, [...search, ...option('ai', 75, 12, 20), ...option('checked', 74, 3, 35), ...option('both', 90, 0, 10)]);
  assert.equal(d.verdict, 'revise');
  assert.equal(d.option, 'checked');
  assert.deepEqual(d.changes, ['check']);
  assert.deepEqual(d.failed, ['wrong']);
});

test('revise: between options with equally many changes, the one with fewer wrong answers', () => {
  const tie = { ...idea, options: { ai: [], a: ['x'], b: ['y'] } };
  const d = decide(tie, [...search, ...option('ai', 10, 50, 20), ...option('a', 80, 4, 20), ...option('b', 75, 1, 20)]);
  assert.equal(d.option, 'b');
});

test('stop: nothing clears the bar', () => {
  const d = decide(idea, [...search, ...option('ai', 60, 5, 20), ...option('checked', 90, 0, 41), ...option('both', 90, 6, 10)]);
  assert.equal(d.verdict, 'stop');
  assert.equal(d.option, null);
  assert.deepEqual(d.failed, ['right']);
});

test('time saved is compared with today, so a slow baseline helps the idea', () => {
  const rows = [...option('ai', 90, 0, 50), ...option('checked', 0, 0, 0), ...option('both', 0, 0, 0)];
  assert.equal(decide(idea, [...option('search', 80, 0, 69), ...rows]).verdict, 'stop');
  assert.equal(decide(idea, [...option('search', 80, 0, 70), ...rows]).verdict, 'go');
});

test('too expensive fails the bar', () => {
  const d = decide(idea, [...search, ...option('ai', 90, 0, 10, 1.01), ...option('checked', 0, 0, 0), ...option('both', 0, 0, 0)]);
  assert.deepEqual(d.failed, ['cents']);
});

test('says how often another draw of questions gives the same verdict', () => {
  const rest = [...option('checked', 0, 50, 0), ...option('both', 0, 50, 0)];
  const clear = decide(idea, [...search, ...option('ai', 95, 0, 10), ...rest]);
  const edge = decide(idea, [...search, ...option('ai', 70, 0, 10), ...rest]);
  assert.equal(clear.same, 1);
  assert.ok(edge.same > 0.4 && edge.same < 0.65, String(edge.same));
  assert.equal(edge.same, decide(idea, [...search, ...option('ai', 70, 0, 10), ...rest]).same, 'repeatable');
});

test('refuses options that were tested on different items', () => {
  const rows = [...search, ...option('ai', 90, 0, 10).slice(1), ...option('checked', 0, 0, 0), ...option('both', 0, 0, 0)];
  assert.throws(() => decide(idea, rows), /ai.*same items/);
});

test('refuses an outcome it does not know', () => {
  const rows = [...search, ...option('ai', 90, 0, 10), ...option('checked', 0, 0, 0), ...option('both', 0, 0, 0)];
  rows[150] = { ...rows[150], outcome: 'maybe' };
  assert.throws(() => decide(idea, rows), /maybe/);
});
