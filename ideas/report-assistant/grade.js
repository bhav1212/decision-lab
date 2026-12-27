const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const NUMBER = new RegExp(`\\b(?:(${Object.keys(TENS).join('|')})(?:[- ](${ONES.slice(1, 10).join('|')}))?|(${ONES.join('|')}))\\b`, 'gi');

// "Fourteen" becomes 14 and "2,300" becomes 2300.
export const plain = text => text
  .replace(NUMBER, (_, tens, unit, one) => one ? ONES.indexOf(one.toLowerCase()) : TENS[tens.toLowerCase()] + (unit ? ONES.indexOf(unit.toLowerCase()) : 0))
  .replace(/(?<=\d)[,\u00a0\u202f ](?=\d{3}\b)/g, '');

export const matches = (pattern, text) => new RegExp(`(?<!\\d|\\d\\.)(?:${pattern})(?!\\d|\\.\\d)`, 'i').test(plain(text));

// Each question ends as right, wrong or none (nothing found). If no report has the answer, finding nothing is right.
const nothing = q => q.reports.length ? 'none' : 'right';

export function assistant(q, reply) {
  if (!reply.found) return nothing(q);
  return q.reports.length && matches(q.accept, reply.answer) ? 'right' : 'wrong';
}

// People open the report that the assistant names.
export function checked(q, reply) {
  if (reply.found && q.reports.includes(reply.report)) return 'right';
  if (reply.found && reply.report === q.old_report) return 'wrong';
  return nothing(q);
}

// People read the search results in order until the answer turns up.
export function searchBox(q, found) {
  const at = found.findIndex(id => q.reports.includes(id));
  if (at >= 0) return { outcome: 'right', read: found.slice(0, at + 1) };
  return { outcome: found.includes(q.old_report) ? 'wrong' : nothing(q), read: found };
}
