#!/usr/bin/env node
// decision-lab <folder>   The folder holds idea.json and results.csv.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readCsv } from './csv.js';
import { decide, misses } from './decide.js';

const EXIT = { go: 0, revise: 2, stop: 3 };
const WHY = { right: 'too few right answers', wrong: 'too many wrong ones', saves: 'too little time saved', cents: 'too much computing' };
const list = parts => parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0];

function load(folder) {
  const idea = JSON.parse(readFileSync(join(folder, 'idea.json'), 'utf8'));
  const rows = readCsv(readFileSync(join(folder, 'results.csv'), 'utf8')).map(row => {
    for (const name of ['seconds', 'cents']) {
      if (row[name] === '' || !Number.isFinite(+row[name])) throw new Error(`"${row[name]}" is not a number of ${name} (${row.item}, ${row.option})`);
    }
    return { ...row, seconds: +row.seconds, cents: +row.cents };
  });
  return { idea, rows };
}

function brief({ idea, rows }) {
  const result = decide(idea, rows), { measured } = result, { bar } = idea, today = measured[idea.today];
  const wide = Math.max(...Object.keys(measured).map(name => name.length)) + 8; // room for "(today)"
  const line = (mark, name, cells) => `${mark} ${name.padEnd(wide)}${cells.map(cell => String(cell).padStart(9)).join('')}`;
  const cells = m => [m.right.toFixed(0), m.wrong.toFixed(0), m.none.toFixed(0), m.seconds.toFixed(0), (today.seconds - m.seconds).toFixed(0), m.cents.toFixed(2)];
  const out = [
    result.verdict.toUpperCase() + (result.changes.length ? ': ' + result.changes.join(' + ') : ''), '', idea.idea, '',
    line(' ', '', ['right', 'wrong', 'nothing', 'seconds', 'saves', 'cents']),
    line(' ', 'the bar', ['≥ ' + bar.right, '≤ ' + bar.wrong, '', '', '≥ ' + bar.saves, '≤ ' + bar.cents]),
    line(' ', `${idea.today} (today)`, [...cells(today).slice(0, 4), '', '']),
    ...Object.keys(idea.options).map(name => line(misses(bar, today, measured[name]).length ? '✗' : '✓', name + (name === idea.plan ? ' (plan)' : ''), cells(measured[name]))), '',
  ];
  if (result.failed.length) out.push(`The plan falls short: ${list(result.failed.map(part => WHY[part]))}.`);
  out.push(`Drawing the questions again would give the same verdict ${Math.round(100 * result.same)} times in 100.`);
  return { text: out.join('\n'), verdict: result.verdict };
}

try {
  if (!process.argv[2]) throw new Error('Usage: decision-lab <folder with idea.json and results.csv>');
  const { text, verdict } = brief(load(process.argv[2]));
  console.log(text);
  process.exitCode = EXIT[verdict];
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
