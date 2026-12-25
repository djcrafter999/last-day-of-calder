/**
 * A whole Cycle in the browser: four bots play it (tools/cycle/play.ts), and
 * the browser player follows them, takes a picture at every turn of the story
 * and opens the same talks by mouse and keys.
 *
 *   npx flagstone capture captures/cycle.ts --as hazel --out data/captures/cycle --size 1280x720 --timeout-ms 3600000 [--browser <chromium>]
 *
 * With --url <server> it plays on a running `flagstone dev`, and
 * CYCLE_FIRST_DAY=<0 to 4> then goes on from a later day of the play.
 *
 * The bots use no admin commands. The capture does: it moves the clock on
 * (loop:skip) when all four wait, stopping for whatever the town does by
 * itself; it teleports the browser player to each picture; and it cuts the
 * 48 real hours before the next Cycle short.
 */
import { capture } from '@flagstone-engine/cli';
import { type Crew, nextCycle, playCycle } from '../tools/cycle/play.ts';
import { type Stage, Waker, at } from '../tools/cycle/waker.ts';

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
/** What the town does on its own: the clock is not moved past the minutes around these. */
const EVENTS = ['06:15', '07:00', '08:00', '10:00', '11:45', '12:00', '13:45', '15:00', '17:00', '18:00', '18:45', '19:00', '19:35', '20:00'].map(at);
const LEAD = 2;
const NEXT_LOOP = 24 * 60;

export const cycle = capture(async (c) => {
  const me = c.player.name;
  const crew = {} as Crew;
  let now = 360;
  let loop = 1;
  let ended = false;
  let over = false;
  const wanted = new Map<string, number>();
  const log = (line: string) => console.log(`${loop} ${clock(now)} ${line}`);

  // The clock, read four times a second.
  const watch = (async () => {
    while (!over) {
      const s = await c.admin('loop:state');
      const m = /loop (\d+), (\d\d:\d\d)/.exec(s);
      if (m !== null) [loop, now] = [Number(m[1]), at(m[2]!)];
      ended = s.includes('sealed');
      await c.wait(250);
    }
  })();
  let skipping = false;
  /** Once every waker waits, moves the clock to just before the first thing anybody waits for. */
  const skip = async () => {
    if (skipping || wanted.size < 4) return;
    const from = now;
    const next = Math.min(...wanted.values(), ...EVENTS.filter((e) => e > from - 3));
    // With nobody waiting for anything but the next loop, the flood plays in full.
    if (next === NEXT_LOOP || next - LEAD - from < 4) return;
    const target = next - LEAD;
    skipping = true;
    log(`(the clock moves on to ${clock(target)})`);
    await c.admin(`loop:skip ${clock(target)}`);
    await c.wait(1500);
    skipping = false;
  };

  let camera = Promise.resolve();
  let n = 0;
  const picture = async (name: string, w: Waker) => {
    const file = `${String(++n).padStart(2, '0')}-${name}`;
    const p = w.bot.self();
    if (w.bot.mapId().endsWith(':calder')) await c.admin(`teleport ${me} ${p.x} ${p.y} ${p.floor}`);
    await c.wait(2200);
    await c.shot(file, { clip: 'page' });
    log(`picture ${file}`);
    // The browser player opens the same talk by mouse, once the waker is done.
    const npc = w.open() === undefined ? undefined : w.bot.find(w.read.findLast((r) => r.npc !== '')?.npc ?? '');
    if (npc === undefined) return;
    await c.player.click(npc.x, npc.y).catch(() => undefined);
    await c.wait(1200);
    if ((await c.player.panel('dialogue:window')) !== null) {
      await c.shot(`${file}-window`, { clip: 'page' });
      await c.player.click(p.x, p.y).catch(() => undefined);
    } else log(`no window for ${file}`);
  };

  const stage: Stage = {
    now: () => now,
    loop: () => loop,
    until: async (waker, minutes) => {
      while (now < minutes) {
        wanted.set(waker, minutes);
        await skip();
        await c.wait(250);
      }
      wanted.delete(waker);
    },
    nextLoop: async (waker) => {
      const today = loop;
      while (loop === today) {
        wanted.set(waker, NEXT_LOOP);
        await skip();
        await c.wait(250);
      }
      wanted.delete(waker);
      await c.wait(2000);
    },
    seconds: (s) => c.wait(s * 1000),
    log,
    beat: (name, w) => {
      camera = camera.then(() => picture(name, w)).catch((e: unknown) => log(`picture ${name} failed: ${String(e)}`));
      return camera;
    },
  };

  await c.wait(6000);
  // By hand: the first minutes of a new player.
  await c.shot('00-first-look', { clip: 'page' });
  await c.player.press('KeyH');
  await c.wait(800);
  await c.shot('00-guide', { clip: 'page' });
  await c.player.press('KeyH');
  await c.player.press('KeyJ');
  await c.wait(800);
  await c.shot('00-journal-empty', { clip: 'page' });
  await c.player.press('KeyJ');
  for (const name of ['rowan', 'ivy', 'juno', 'marlow'] as const) crew[name] = new Waker(await c.bot(name), stage);
  try {
    await playCycle(stage, crew, Number(process.env['CYCLE_FIRST_DAY'] ?? 0));
    c.expect(ended, 'the ending seals the town');
    await c.shot('90-journal', { clip: 'page' });
    log(await c.admin('loop:cycle after 5'));
    await nextCycle(stage, crew);
    log(await c.admin('loop:state'));
  } finally {
    over = true;
    await watch;
    log(`stepped aside: ${JSON.stringify(Object.values(crew).flatMap((w) => w.jams))}`);
  }
});
