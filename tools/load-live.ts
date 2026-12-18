// Load test against a running server in real time (#65): 20 bots wander between the town's marks,
// talk to whoever is next to them, and stay for a whole loop and its reset.
// Usage: node tools/load-live.ts <server url> <server pid> <minutes> > result.json
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connectBot } from '@flagstone-engine/bots';

const [url = 'http://127.0.0.1:3000', pid = '', minutesArg = '31'] = process.argv.slice(2);
const marks = (JSON.parse(readFileSync(new URL('../content/maps/calder/entities.json', import.meta.url), 'utf8')) as { type: string; x: number; y: number; props: { floor?: number } }[])
  .filter((e) => e.type === 'calder_mark')
  .map((e) => ({ x: e.x, y: e.y, floor: e.props.floor ?? 0 }));
let seed = 65;
const rand = (n: number) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
};
const rssMb = () => Number(execFileSync('ps', ['-o', 'rss=', '-p', pid]).toString().trim()) / 1024;

const bots = [];
for (let i = 0; i < 20; i++) bots.push(await connectBot(url, { name: `load${String(i).padStart(2, '0')}`, timeoutTicks: 400 }));
const samples: { minute: number; rssMb: number }[] = [];
let talks = 0;
const end = Date.now() + Number(minutesArg) * 60_000;
const started = Date.now();
let nextSample = Date.now();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
while (Date.now() < end) {
  for (const b of bots) {
    const m = marks[rand(marks.length)]!;
    void b.intent('core:moveTo', { x: m.x + rand(3) - 1, y: m.y + 1, floor: m.floor }).catch(() => undefined);
  }
  await sleep(15_000);
  for (const b of bots) {
    const me = b.self();
    const near = b.entities().find((e) => e.id !== me.id && e.name !== undefined && e.floor === me.floor && Math.max(Math.abs(e.x - me.x), Math.abs(e.y - me.y)) <= 1);
    if (near !== undefined) void b.intent('dialogue:talk', { entity: near.id }).then((r) => { if (r.ok) talks++; }).catch(() => undefined);
  }
  await sleep(5_000);
  for (const b of bots) void b.intent('dialogue:close', {}).catch(() => undefined);
  if (Date.now() >= nextSample) {
    samples.push({ minute: Math.round((Date.now() - started) / 60_000), rssMb: Math.round(rssMb()) });
    nextSample += 60_000;
  }
}
const heard = bots[0]!.heard().map((h) => h.text).filter((t) => t.startsWith('Morning.'));
console.log(JSON.stringify({ bots: bots.length, talks, maxRssMb: Math.max(...samples.map((s) => s.rssMb)), heard, samples }, null, 1));
for (const b of bots) b.close();
process.exit(0);
