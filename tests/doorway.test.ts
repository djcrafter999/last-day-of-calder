import { fileURLToPath } from 'node:url';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS, put, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

/** The Drowsy Heron's front door is one tile wide: inn_hall is west of it, inn_door (the step outside) east. */
const DOOR = { x: 52, y: 80 };

const at = (world: TestWorld, npc: string, place: string) => {
  const p = whereIs(world, npc);
  const m = world.server.modules.use('schedule').place(place);
  return p !== undefined && m !== undefined && p.floor === m.floor && Math.max(Math.abs(p.x - m.x), Math.abs(p.y - m.y)) <= 1;
};

/** Sends a townsperson to `from` for 07:00 and on to `to` at `leave`. */
const send = (world: TestWorld, npc: string, from: string, to: string, leave = '07:05') =>
  world.server.modules.use('schedule').override(`${NS}${npc}`, { stops: [{ at: '07:00', place: from }, { at: leave, place: to }] });

scenario('R11: two townsfolk who meet head-on in the inn door both get through', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 2 });
  send(world, 'tamsin', 'inn_hall', 'inn_door');
  send(world, 'pip', 'inn_door', 'inn_hall', '07:06'); // a minute later: Tamsin is in the door when they meet
  world.command('loop:skip 07:04');
  await world.advance({ seconds: 1 });
  expect(at(world, 'tamsin', 'inn_hall')).toBe(true);
  expect(at(world, 'pip', 'inn_door')).toBe(true);
  await world.advance({ seconds: 14 });
  expect(at(world, 'tamsin', 'inn_door')).toBe(true);
  expect(at(world, 'pip', 'inn_hall')).toBe(true);
});

scenario('R11: a townsperson waits for a player standing in the inn door, and walks on within 6 seconds of the way clearing', async (t) => {
  const world = await t.startGame(game);
  const bot = await world.bot('dora');
  await world.advance({ seconds: 2 });
  send(world, 'tamsin', 'inn_hall', 'inn_door');
  world.command('loop:skip 07:04');
  await put(world, bot, DOOR.x, DOOR.y);
  await bot.moveTo(DOOR.x, DOOR.y);
  expect({ x: bot.self().x, y: bot.self().y }).toEqual(DOOR);
  await world.advance({ seconds: 20 });
  expect(whereIs(world, 'tamsin')!.x).toBeLessThan(DOOR.x);
  await put(world, bot, 62, 76);
  await world.advance({ seconds: 6 });
  expect(at(world, 'tamsin', 'inn_door')).toBe(true);
});
