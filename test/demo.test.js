import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../scripts/build-demo.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('the demo page matches the results and the code', () => assert.ok(build() === read('docs/index.html'), 'run npm run demo'));
