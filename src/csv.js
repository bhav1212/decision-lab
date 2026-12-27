// Just enough CSV: commas, quotes and line breaks.
export function readCsv(text) {
  const rows = [[]];
  for (const [, quoted, bare, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^,"\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted === undefined ? bare : quoted.replaceAll('""', '"'));
    if (end !== ',') rows.push([]);
  }
  const [head, ...body] = rows.filter(row => row.length > 1 || row[0]);
  return body.map((row, i) => {
    if (row.length !== head.length) throw new Error(`Line ${i + 2} has ${row.length} values, not ${head.length}`);
    return Object.fromEntries(head.map((name, k) => [name, row[k]]));
  });
}

export function writeCsv(rows) {
  const cell = value => /[",\n]/.test(value) ? `"${String(value).replaceAll('"', '""')}"` : String(value);
  const names = Object.keys(rows[0]);
  return [names, ...rows.map(row => names.map(name => row[name]))].map(row => row.map(cell).join(',')).join('\n') + '\n';
}
