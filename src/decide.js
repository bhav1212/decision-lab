// Turns test results into go, revise or stop. The demo page runs this same file.

const OUTCOMES = ['right', 'none', 'wrong'];

// Rows of one option: { outcome, seconds, cents }. Outcomes come back per 100.
export function measure(rows, picks) {
  const n = rows.length, sum = { right: 0, none: 0, wrong: 0 };
  let seconds = 0, cents = 0;
  for (let i = 0; i < n; i++) {
    const row = rows[picks ? picks[i] : i];
    sum[row.outcome]++; seconds += row.seconds; cents += row.cents;
  }
  const per = x => 100 * x / n;
  return { right: per(sum.right), wrong: per(sum.wrong), none: per(sum.none), seconds: seconds / n, cents: cents / n };
}

// The parts of the bar that an option misses.
export function misses(bar, today, option) {
  const slack = 1e-9; // sums of seconds are not exact
  return [
    option.right < bar.right - slack && 'right',
    option.wrong > bar.wrong + slack && 'wrong',
    today.seconds - option.seconds < bar.saves - slack && 'saves',
    option.cents > bar.cents + slack && 'cents',
  ].filter(Boolean);
}

function verdict(idea, measured) {
  const today = measured[idea.today];
  const passing = Object.keys(idea.options).filter(name => !misses(idea.bar, today, measured[name]).length);
  if (passing.includes(idea.plan)) return { verdict: 'go', option: idea.plan };
  passing.sort((a, b) => idea.options[a].length - idea.options[b].length || measured[a].wrong - measured[b].wrong
    || measured[b].right - measured[a].right || measured[a].seconds - measured[b].seconds);
  return passing.length ? { verdict: 'revise', option: passing[0] } : { verdict: 'stop', option: null };
}

function random(seed) { // mulberry32, so that the same results always give the same report
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

function group(idea, rows) {
  const names = [idea.today, ...Object.keys(idea.options)], groups = {};
  for (const name of names) groups[name] = rows.filter(row => row.option === name).sort((a, b) => a.item < b.item ? -1 : 1);
  const items = groups[idea.today].map(row => row.item).join('\n');
  if (!items) throw new Error(`No results for "${idea.today}"`);
  for (const name of names) {
    if (groups[name].map(row => row.item).join('\n') !== items) throw new Error(`"${name}" needs one result for each of the same items as "${idea.today}"`);
    const odd = groups[name].find(row => !OUTCOMES.includes(row.outcome));
    if (odd) throw new Error(`Outcome "${odd.outcome}" of ${odd.item} is not one of ${OUTCOMES.join(', ')}`);
  }
  return groups;
}

export function decide(idea, rows, { draws = 1000 } = {}) {
  const groups = group(idea, rows), names = Object.keys(groups);
  const all = picks => Object.fromEntries(names.map(name => [name, measure(groups[name], picks)]));
  const measured = all(), result = verdict(idea, measured);
  const n = groups[idea.today].length, next = random(1);
  let same = 0;
  for (let i = 0; i < draws; i++) {
    const picks = Array.from({ length: n }, () => Math.floor(next() * n));
    if (verdict(idea, all(picks)).verdict === result.verdict) same++;
  }
  return {
    ...result, changes: result.option ? idea.options[result.option] : [],
    failed: misses(idea.bar, measured[idea.today], measured[idea.plan]), measured, same: same / draws,
  };
}
