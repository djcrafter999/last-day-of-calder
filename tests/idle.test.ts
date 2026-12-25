import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect, test } from 'vitest';
import { IdleLine } from '../modules/schedule/shared.ts';
import { type Bot, NS, goTo, put, talkTo } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const dir = fileURLToPath(new URL('../content/calder_routine/', import.meta.url));

const lines = (bot: Bot) =>
  bot
    .events()
    .filter((e) => e.name === IdleLine.name)
    .map((e) => (e.data as { text: string }).text);
const count = (bot: Bot, text: string) => lines(bot).filter((l) => l === text).length;
/** Puts a bot on a tile beside a place mark. */
const at = async (world: TestWorld, bot: Bot, place: string, dx: number, dy = 0) => {
  const p = world.server.modules.use('schedule').place(place)!;
  await put(world, bot, p.x + dx, p.y + dy, p.floor);
};
const YARD = "Fine morning, if you don't look too hard.";

test('idle lines: every stop in town has one of its own', () => {
  const all = readdirSync(dir).flatMap((f) => {
    const r = JSON.parse(readFileSync(dir + f, 'utf8')) as { stops: { at: string; place: string | null; say?: string }[] };
    for (const s of r.stops) expect(s.say !== undefined, `${f} ${s.at}`).toBe(s.place !== null);
    return r.stops.flatMap((s) => s.say ?? []);
  });
  expect(new Set(all).size).toBe(all.length);
});

scenario('idle lines: a player near Hal in the yard sees his line, not in chat, and again only after 90 seconds', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  await at(world, alice, 'mill_yard', 1);
  await at(world, bob, 'mill_yard', 6, 2); // out of range
  world.command('loop:skip 07:00');
  await world.advance({ seconds: 5 });
  expect(count(alice, YARD)).toBe(1);
  expect(count(bob, YARD)).toBe(0);
  expect(alice.heard().some((l) => l.text.includes(YARD))).toBe(false);
  await world.advance({ seconds: 50 }); // 07:27, still in the yard
  expect(count(alice, YARD)).toBe(1);
  // Pip is at the tower door from noon: the same line comes round again after 90 seconds.
  await at(world, alice, 'tower_base', 0, 1);
  world.command('loop:skip 12:30');
  await world.advance({ seconds: 80 });
  expect(count(alice, "I'm only here for the shade.")).toBe(1);
  await world.advance({ seconds: 15 });
  expect(count(alice, "I'm only here for the shade.")).toBe(2);
});

scenario('idle lines: in a full Pike a player sees one line at a time, 12 seconds apart', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  await at(world, alice, 'pike_bar', 0, 2);
  world.command('loop:skip 12:20'); // Moll, Sedge, Hal, Ned and Bram
  await world.advance({ seconds: 1 });
  const seen: number[] = [];
  for (let s = 0; s < 40; s++) {
    const before = lines(alice).length;
    await world.advance({ seconds: 1 });
    const now = lines(alice).length;
    expect(now - before).toBeLessThanOrEqual(1);
    if (now > before) seen.push(s);
  }
  expect(seen.length).toBeGreaterThanOrEqual(3);
  for (let i = 1; i < seen.length; i++) expect(seen[i]! - seen[i - 1]!).toBeGreaterThanOrEqual(12);
  expect(new Set(lines(alice)).size).toBe(lines(alice).length);
});

scenario('idle lines: none in a conversation, from someone sent elsewhere, or in the flood', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const alice = await world.bot('alice');
  world.command('loop:skip 10:00');
  await talkTo(world, alice, 'tamsin');
  const talking = lines(alice).length;
  await world.advance({ seconds: 20 });
  expect(lines(alice).length).toBe(talking);
  await alice.intent('dialogue:close', {});
  await world.advance({ seconds: 13 });
  expect(lines(alice)).toContain('Sheets, soup, stairs. Round we go.');
  // Hal, sent to the hill gate for the day, has nothing to say there.
  schedule.override(`${NS}hal`, { stops: [{ at: '10:00', place: 'hill_gate' }] });
  await goTo(world, alice, 'hill_gate', 0, -1);
  await world.advance({ seconds: 40 });
  const before = lines(alice).length;
  await world.advance({ seconds: 20 });
  expect(lines(alice).length).toBe(before);
  // The flood: Moll is still behind her bar, and silent.
  await at(world, alice, 'pike_bar', 0, 2);
  world.command('loop:skip 20:01');
  await world.advance({ seconds: 1 });
  const flood = lines(alice).length;
  await world.advance({ seconds: 25 });
  expect(world.server.modules.use('loop').phase()).toBe('flood');
  expect(lines(alice).length).toBe(flood);
});
