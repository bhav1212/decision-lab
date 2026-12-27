// The search box: BM25 over the title and text of each report.
import { reports } from './files.js';

const SKIP = new Set('a an and are as at be been by can did do does for from had has have how i in is it its many much my of on one or our that the their there they this to was we were what when where which who why will with you'.split(' '));

const stem = word => word.replace(/ies$/, 'y').replace(/(ss|us|is)$/, '$1$1').replace(/(?:ing|ed|es|s|e)$/, '');
export const words = text => (text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter(word => !SKIP.has(word)).map(word => word.length > 3 ? stem(word) : word);

const pages = reports.map(r => ({ id: r.id, words: words(r.title + ' ' + r.text) }));
const mean = pages.reduce((sum, page) => sum + page.words.length, 0) / pages.length;
const count = (list, word) => list.reduce((n, other) => n + (other === word), 0);

export function search(question, top = 3) {
  const wanted = [...new Set(words(question))].map(word => {
    const df = pages.filter(page => page.words.includes(word)).length;
    return [word, Math.log(1 + (pages.length - df + .5) / (df + .5))];
  });
  return pages.map(page => {
    const long = 1.2 * (.25 + .75 * page.words.length / mean);
    return [page.id, wanted.reduce((sum, [word, weight]) => { const tf = count(page.words, word); return sum + weight * tf * 2.2 / (tf + long); }, 0)];
  }).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, top).map(([id]) => id);
}

// What a search that never misses would show.
export function perfect(q) {
  const usual = search(q.question);
  return q.reports.length ? [q.reports[0], ...usual.filter(id => id !== q.reports[0])].slice(0, 3) : usual;
}
