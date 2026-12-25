import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/flags/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { Position } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const NS = 'last-day-of-calder:';

const onBed = (world: TestWorld, p: { x: number; y: number; floor: number }) => {
  const schedule = world.server.modules.use('schedule');
  return [...Array(20).keys()].some((i) => {
    const b = schedule.place(`bed_${i + 1}`);
    return b !== undefined && b.x === p.x && b.y === p.y && b.floor === p.floor;
  });
};

scenario('R4, R5, R8: the reset list, and what survives it', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const quests = world.server.modules.use('quests');
  const loop = world.server.modules.use('loop');
  const schedule = world.server.modules.use('schedule');
  await world.advance({ seconds: 2 });
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const a = alice.self().id as EntityId;
  const b = bob.self().id as EntityId;
  for (const e of [a, b]) {
    flags.set(e, 'today.ada_trust', 1);
    flags.set(e, 'memory.hal_debt', 2);
    flags.set(e, 'deed.s1', 1);
    expect(quests.start(e, `${NS}first_bell`)).toEqual({ ok: true });
  }
  expect(quests.start(a, `${NS}s1_millers_debt`)).toEqual({ ok: true });
  // Alice talks to Hal at the mill; a moved Hal.
  world.command('loop:skip 07:10');
  await world.advance({ seconds: 1 });
  const yard = schedule.place('mill_yard')!;
  expect(await alice.moveTo(yard.x + 2, yard.y)).toEqual({ ok: true });
  await alice.intent('dialogue:talk', { entity: schedule.entity(`${NS}hal`) as EntityId });
  await world.advance({ ticks: 1 });
  expect(alice.self().get(OpenDialogue)).toBeTruthy();
  const before = loop.state().loop;

  world.command('loop:reset');
  await world.advance({ ticks: 2 });

  expect(alice.self().get(OpenDialogue) ?? null).toBeNull(); // 1
  for (const e of [a, b]) {
    expect(flags.get(e, 'today.ada_trust')).toBe(0); // 2
    expect(flags.get(e, 'loop.last')).toBe(before + 1);
    expect(flags.get(e, 'memory.hal_debt')).toBe(2); // R5
    expect(flags.get(e, 'deed.s1')).toBe(1);
    expect(quests.state(e, `${NS}first_bell`)).toBe('active');
  }
  expect(quests.state(a, `${NS}s1_millers_debt`)).toBe('none'); // R8
  expect(onBed(world, alice.self())).toBe(true);
  expect(onBed(world, bob.self())).toBe(true);
  expect(alice.self().x === bob.self().x && alice.self().y === bob.self().y).toBe(false);
  expect(world.instance(`${NS}calder`)?.tileOverrides()).toEqual([]); // 4
  const hal = world.instance(`${NS}calder`)?.entities.get(schedule.entity(`${NS}hal`) as EntityId, Position);
  const floor = schedule.place('mill_floor')!;
  expect(hal !== undefined && Math.abs(hal.x - floor.x) <= 1 && Math.abs(hal.y - floor.y) <= 1).toBe(true); // 5
  expect(loop.time()).toBe('06:00'); // 6
  expect(loop.state().loop).toBe(before + 1); // 7
  expect(alice.heard().some((l) => l.text === `Morning. The same morning. Loop ${before + 1}.`)).toBe(true); // 8
});

scenario('R6: a character offline during a reset wakes in a bed without its today flags', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  let alice = await world.bot('alice');
  flags.set(alice.self().id as EntityId, 'today.ada_trust', 1);
  await alice.moveTo(62, 78);
  alice.close();
  await world.advance({ seconds: 2 });
  world.command('loop:reset');
  await world.advance({ seconds: 1 });
  alice = await world.bot('alice');
  await world.advance({ ticks: 2 });
  expect(flags.get(alice.self().id as EntityId, 'today.ada_trust')).toBe(0);
  expect(onBed(world, alice.self())).toBe(true);
  // Truly offline (saved and gone, as after a restart): the login runs her part of the reset.
  flags.set(alice.self().id as EntityId, 'today.ada_trust', 1);
  expect(await alice.moveTo(62, 78)).toEqual({ ok: true });
  await world.restart();
  world.command('loop:reset');
  await world.advance({ seconds: 1 });
  alice = await world.bot('alice');
  await world.advance({ ticks: 2 });
  expect(world.server.modules.use('flags').get(alice.self().id as EntityId, 'today.ada_trust')).toBe(0);
  expect(onBed(world, alice.self())).toBe(true);
});

scenario('R7: a character back in the same loop keeps its place; a new one wakes in a bed at the hour', async (t) => {
  const world = await t.startGame(game);
  const flags = world.server.modules.use('flags');
  const loop = world.server.modules.use('loop');
  let alice = await world.bot('alice');
  await world.advance({ ticks: 2 });
  expect(await alice.moveTo(62, 78)).toEqual({ ok: true });
  flags.set(alice.self().id as EntityId, 'today.ada_trust', 1);
  alice.close();
  await world.advance({ seconds: 2 });
  alice = await world.bot('alice');
  await world.advance({ ticks: 2 });
  expect(flags.get(alice.self().id as EntityId, 'today.ada_trust')).toBe(1);
  expect(alice.self()).toMatchObject({ x: 62, y: 78 });
  world.command('loop:skip 14:00');
  const carol = await world.bot('carol');
  await world.advance({ ticks: 2 });
  expect(loop.time()).toBe('14:00');
  expect(onBed(world, carol.self())).toBe(true);
});
