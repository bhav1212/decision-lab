// Asks a local model every question and keeps each answer with its waiting time.
//   node ideas/report-assistant/ask.js <name> <usual|perfect> [practice|test] [server]
// The server is llama.cpp's llama-server, or anything else with the same chat interface.
import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { reports, questions } from './files.js';
import { search, perfect } from './search.js';

const [model, how = 'usual', set = 'test', server = 'http://127.0.0.1:8080'] = process.argv.slice(2);
if (!model || !['usual', 'perfect'].includes(how) || !['practice', 'test'].includes(set)) {
  console.error('Usage: node ideas/report-assistant/ask.js <name> <usual|perfect> [practice|test] [server]');
  process.exit(1);
}

const TASK = `You answer questions from the staff of the Drostheim Trials Office, using only the reports below.
- Answer in one short sentence.
- If two reports disagree, the later one is right.
- If the reports don't say, answer that they don't and set "found" to false. Don't guess.
- "report" is the number of the report that your answer comes from.`;

const schema = {
  type: 'object', additionalProperties: false, required: ['answer', 'found', 'report'],
  properties: { answer: { type: 'string', maxLength: 300 }, found: { type: 'boolean' }, report: { type: 'integer' } }, // in this order
};

async function chat(content) {
  const start = performance.now();
  const response = await fetch(server + '/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'system', content: TASK }, { role: 'user', content }], temperature: 0, seed: 1, max_tokens: 160,
      chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } },
    }),
  });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  const text = (await response.json()).choices[0].message.content;
  return { reply: JSON.parse(text), seconds: Math.round(performance.now() - start) / 1000 };
}

const dir = new URL(`./answers/`, import.meta.url), file = new URL(`${set === 'test' ? '' : set + '-'}${model}-${how}.jsonl`, dir);
mkdirSync(dir, { recursive: true });
const saved = file => existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : [];
const done = new Set(saved(file).map(line => line.id));
// Where a perfect search shows the same reports in the same order, the answer from the usual search counts.
const usual = how === 'perfect' ? saved(new URL(file.href.replace('-perfect.jsonl', '-usual.jsonl'))) : [];

if (!done.size) await chat('Say hello.'); // loads the model and the task, as on a server that is already running
for (const q of questions.filter(q => q.set === set && !done.has(q.id))) {
  const found = how === 'perfect' ? perfect(q) : search(q.question);
  const twin = usual.find(line => line.id === q.id && line.found.join() === found.join());
  if (twin) { appendFileSync(file, JSON.stringify(twin) + '\n'); continue; }
  const pages = found.map(id => reports.find(r => r.id === id)).map(r => `Report ${r.id}: ${r.title} (${r.date})\n${r.text}`).join('\n\n');
  const { reply, seconds } = await chat(`${pages}\n\nQuestion: ${q.question}`);
  appendFileSync(file, JSON.stringify({ id: q.id, found, reply, seconds }) + '\n');
  console.log(q.id, seconds + 's', reply.found ? `${reply.answer} [${reply.report}]` : '(nothing found)');
}
