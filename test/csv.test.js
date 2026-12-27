import test from 'node:test';
import assert from 'node:assert/strict';
import { readCsv, writeCsv } from '../src/csv.js';

test('reads what it writes', () => {
  const rows = [{ a: '1', b: 'x, "y"' }, { a: '', b: 'line\nbreak' }];
  assert.deepEqual(readCsv(writeCsv(rows)), rows);
});
test('reads a file without a final line break', () => assert.deepEqual(readCsv('a,b\r\n1,2'), [{ a: '1', b: '2' }]));
test('names the line that is too short', () => assert.throws(() => readCsv('a,b\n1,2\n3\n'), /Line 3/));
