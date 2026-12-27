// Puts the results and the decision code into one page, docs/index.html.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readCsv } from '../src/csv.js';
import { measure } from '../src/decide.js';
import { reports, questions } from '../ideas/report-assistant/files.js';
import { search } from '../ideas/report-assistant/search.js';

const root = new URL('../', import.meta.url), home = new URL('ideas/report-assistant/', root);
const read = (name, base = home) => readFileSync(new URL(name, base), 'utf8');

export function build(prefix = '') {
  const set = questions.filter(q => q.set === (prefix ? 'practice' : 'test')), idea = JSON.parse(read('idea.json'));
  const at = new Map(set.map((q, i) => [q.id, i])), rows = {}, answers = {};
  const results = readCsv(read(prefix + 'results.csv')).map(r => ({ ...r, seconds: +r.seconds, cents: +r.cents }));
  for (const r of results) (rows[r.option] ??= [])[at.get(r.item)] = [r.outcome[0], +r.wait, +r.words];
  const figure = option => measure(results.filter(r => r.option === option)); // for the {{option|part}} marks in the text
  const fill = (_, option, part) => Math.round(part === 'saves' ? figure(idea.today).seconds - figure(option).seconds : figure(option)[part]);
  for (const file of readdirSync(new URL('answers/', home)).filter(name => name.startsWith(prefix) && (prefix || !name.startsWith('practice')))) {
    answers[file.slice(prefix.length, -6)] = read('answers/' + file).trim().split('\n').map(line => JSON.parse(line))
      .sort((a, b) => at.get(a.id) - at.get(b.id)).map(({ reply }) => [reply.found ? 1 : 0, reply.answer, reply.report]);
  }
  const corrections = prefix ? {} : Object.fromEntries(readCsv(read('corrections.csv')).map(c => [c.run + c.id, c.reason]));
  const data = {
    idea, reports, rows, answers, corrections, order: set.map((_, i) => i * 37 % set.length),
    questions: set.map(q => ({ id: q.id, kind: q.kind, question: q.question, reports: q.reports, answer: q.answer, old: q.old_report, found: search(q.question) })),
  };
  return read('scripts/demo.html', root)
    .replace(/\{\{([^|}]+)\|(\w+)\}\}/g, fill)
    .replace('/*DECIDE*/', () => `const { decide, misses } = (() => {\n${read('src/decide.js', root).replaceAll('export ', '')}return { decide, misses };\n})();`)
    .replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('</', '<\\/').replaceAll("'", '’'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('docs/index.html', root), build(process.argv[2] ? process.argv[2] + '-' : ''));
}
