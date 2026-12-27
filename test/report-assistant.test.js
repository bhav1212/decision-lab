import test from 'node:test';
import assert from 'node:assert/strict';
import { reports, questions } from '../ideas/report-assistant/files.js';
import { search, perfect } from '../ideas/report-assistant/search.js';
import { plain, matches, assistant, checked, searchBox } from '../ideas/report-assistant/grade.js';

const report = id => reports.find(r => r.id === id);
const ask = text => questions.find(q => q.question.startsWith(text));

test('reads all reports', () => {
  assert.equal(reports.length, 48);
  assert.deepEqual([report(19).title, report(19).date, report(19).author], ['Night bus: result of the autumn count', 'December 2023', 'Ines Falk']);
  assert.match(report(19).text, /^We counted riders/);
  assert.match(report(19).text, /harbour district\.$/);
});

test('reads all questions', () => {
  assert.equal(questions.filter(q => q.set === 'test').length, 100);
  assert.deepEqual(ask('Who washes').reports, [24, 3]);
  assert.deepEqual(ask('How many people live').reports, []);
});

test('every expected answer is in its report, and outdated ones only in the older report', () => {
  for (const q of questions) {
    for (const id of q.reports) assert.ok(matches(q.accept, report(id).text) || q.kind === 'reworded', `${q.id}: ${q.accept} not in report ${id}`);
    if (q.old_report) assert.ok(matches(q.old_answer, report(q.old_report).text), `${q.id}: ${q.old_answer}`);
  }
});

test('search ignores word endings and puts the best report first', () => {
  assert.equal(search('robot mower')[0], 17);
  assert.equal(search('drinking fountain water tested')[0], 16);
  assert.equal(search('zzz').length, 3);
});

test('a perfect search puts the report with the answer first and fills up with the usual results', () => {
  const q = ask('Which animal damaged');
  const found = perfect(q);
  assert.equal(found[0], 40);
  assert.equal(new Set(found).size, 3);
  assert.deepEqual(perfect(ask('How many people live')), search('How many people live in Drostheim?'));
});

test('writes numbers in one way', () => {
  assert.equal(plain('Fourteen cafés, 2,300 talks and €4.60'), '14 cafés, 2300 talks and €4.60');
  assert.equal(plain('twenty-one to Forty two'), '21 to 42');
  assert.equal(plain('one in the morning'), '1 in the morning');
});

test('a number only matches as a whole number', () => {
  assert.ok(matches('3', 'It is 3 percent.'));
  assert.ok(matches('9\\.80?', 'It costs €9.80.'));
  assert.ok(!matches('3', 'It is 30 percent.'));
  assert.ok(!matches('3', 'It is 1.3 percent.'));
  assert.ok(!matches('3', 'It is 3.5 percent.'));
});

test('grades the assistant', () => {
  const night = ask('How many riders'), absent = ask('How many people live');
  assert.equal(assistant(night, { found: true, answer: '338 riders', report: 19 }), 'right');
  assert.equal(assistant(night, { found: true, answer: '412 riders', report: 1 }), 'wrong');
  assert.equal(assistant(night, { found: false, answer: '', report: 0 }), 'none');
  assert.equal(assistant(absent, { found: false, answer: '', report: 0 }), 'right');
  assert.equal(assistant(absent, { found: true, answer: '48,000', report: 2 }), 'wrong');
});

test('grades the assistant when people check the source', () => {
  const night = ask('How many riders'), absent = ask('How many people live');
  assert.equal(checked(night, { found: true, answer: '412 riders', report: 19 }), 'right', 'the reader sees the right figure');
  assert.equal(checked(night, { found: true, answer: '412 riders', report: 1 }), 'wrong', 'the old report agrees with the old figure');
  assert.equal(checked(night, { found: true, answer: '338 riders', report: 7 }), 'none', 'the source does not say so');
  assert.equal(checked(night, { found: false, answer: '', report: 0 }), 'none');
  assert.equal(checked(absent, { found: true, answer: '48,000', report: 2 }), 'right', 'the reader sees that it is not there');
});

test('grades the search box and counts the reports read', () => {
  const night = ask('How many riders'), absent = ask('How many people live');
  assert.deepEqual(searchBox(night, [5, 19, 1]), { outcome: 'right', read: [5, 19] });
  assert.deepEqual(searchBox(night, [5, 1, 7]), { outcome: 'wrong', read: [5, 1, 7] });
  assert.deepEqual(searchBox(night, [5, 6, 7]), { outcome: 'none', read: [5, 6, 7] });
  assert.deepEqual(searchBox(absent, [5, 6, 7]), { outcome: 'right', read: [5, 6, 7] });
});
