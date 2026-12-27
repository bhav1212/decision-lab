// Turns the recorded answers into results.csv, one row per question and option.
//   node ideas/report-assistant/score.js [practice]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readCsv, writeCsv } from '../../src/csv.js';
import { reports, questions } from './files.js';
import { search } from './search.js';
import { assistant, checked, searchBox } from './grade.js';

const WORDS_A_MINUTE = 238, CENTS_AN_HOUR = 14;
const count = text => text.trim().split(/\s+/).length;
const page = id => { const r = reports.find(r => r.id === id); return r ? count(`${r.title} ${r.text}`) : 0; };
const round = (x, digits) => +x.toFixed(digits);

export function score(questions, answers, corrections) {
  const rows = [];
  const add = (q, option, outcome, words, wait = 0) => rows.push({
    item: q.id, option, outcome, seconds: round(wait + words * 60 / WORDS_A_MINUTE, 2), cents: round(wait * CENTS_AN_HOUR / 3600, 5), wait, words,
  });
  for (const q of questions) {
    const { outcome, read } = searchBox(q, search(q.question));
    add(q, 'search box', outcome, read.reduce((sum, id) => sum + page(id), 0));
  }
  for (const [run, lines] of Object.entries(answers)) {
    const [model, how] = run.split('-'), name = model + (how === 'perfect' ? ', perfect search' : '');
    for (const q of questions) {
      const { reply, seconds } = lines.find(line => line.id === q.id);
      const said = count(reply.found ? reply.answer : 'The reports don’t say.');
      const fix = corrections.find(c => c.id === q.id && c.run === run);
      add(q, name, fix?.outcome ?? assistant(q, reply), said, seconds);
      add(q, name + ', checked', checked(q, reply), said + (reply.found ? page(reply.report) : 0), seconds);
    }
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const set = process.argv[2] ?? 'test', here = new URL('./', import.meta.url), prefix = set === 'test' ? '' : set + '-';
  const answers = {};
  for (const file of readdirSync(new URL('answers/', here)).sort()) {
    const name = file.match(new RegExp(`^${prefix}(\\w+-\\w+)\\.jsonl$`))?.[1];
    if (name) answers[name] = readFileSync(new URL('answers/' + file, here), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  }
  const fixes = new URL('corrections.csv', here);
  const rows = score(questions.filter(q => q.set === set), answers, existsSync(fixes) ? readCsv(readFileSync(fixes, 'utf8')) : []);
  writeFileSync(new URL(prefix + 'results.csv', here), writeCsv(rows));
  console.log(`${rows.length} rows`);
}
