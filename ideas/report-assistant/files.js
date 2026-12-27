import { readFileSync } from 'node:fs';
import { readCsv } from '../../src/csv.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

export const reports = read('reports.md').split(/\n## (?=\d+\. )/).slice(1).map(part => {
  const [head, by, , text] = part.trim().split('\n');
  const [, id, title] = head.match(/^(\d+)\. (.+)$/), [date, author] = by.split(', ');
  return { id: +id, title, date, author, text };
});

export const questions = readCsv(read('questions.csv')).map(q => ({
  ...q, reports: q.reports ? q.reports.split(' ').map(Number) : [], old_report: q.old_report ? +q.old_report : null,
}));
