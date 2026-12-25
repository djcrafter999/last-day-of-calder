import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { Position } from '@flagstone-engine/sim';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const NS = 'last-day-of-calder:';

scenario('R12: talking to Hal at 06:44 holds him; after 30 real seconds he leaves for the yard', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  await world.advance({ seconds: 2 });
  const floor = schedule.place('mill_floor');
  if (floor === undefined) throw new Error('no mill floor');
  const alice = await world.bot('alice');
  expect(await alice.moveTo(floor.x + 1, floor.y)).toEqual({ ok: true });
  world.command('loop:skip 06:44');
  await world.advance({ ticks: 2 });
  const hal = schedule.entity(`${NS}hal`) as EntityId;
  const town = world.instance(`${NS}calder`);
  const start = town?.entities.get(hal, Position);
  if (start === undefined) throw new Error('Hal is not in town');
  expect(await alice.intent('dialogue:talk', { entity: hal })).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  expect(alice.self().get(OpenDialogue)).toBeTruthy();
  await world.advance({ seconds: 20 }); // past 06:45: he would have left
  expect(town?.entities.get(hal, Position)).toMatchObject({ x: start.x, y: start.y });
  expect(alice.self().get(OpenDialogue)).toBeTruthy();
  await world.advance({ seconds: 12 });
  expect(alice.self().get(OpenDialogue) ?? null).toBeNull();
  expect(alice.heard().some((l) => l.text.includes("The mill won't wait"))).toBe(true);
  await world.advance({ seconds: 20 });
  const yard = schedule.place('mill_yard');
  const p = town?.entities.get(hal, Position);
  expect(p !== undefined && yard !== undefined && Math.abs(p.x - yard.x) <= 1 && Math.abs(p.y - yard.y) <= 1).toBe(true);
});

scenario('R12: with her sorrow mended Wren is not packing: she leaves a talk with another line', async (t) => {
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  await world.advance({ seconds: 2 });
  const alice = await world.bot('alice');
  const leaves = async () => {
    world.command('loop:reset');
    world.command('loop:skip 08:30');
    await world.advance({ seconds: 1 });
    const wren = schedule.entity(`${NS}wren`) as EntityId;
    const at = world.instance(`${NS}calder`)!.entities.get(wren, Position)!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if ((await alice.moveTo(at.x + dx, at.y + dy)).ok) break;
    expect(await alice.intent('dialogue:talk', { entity: wren })).toEqual({ ok: true });
    await world.advance({ seconds: 32 });
    return alice.heard().filter((l) => l.text.startsWith('Wren Marrow:')).map((l) => l.text).at(-1);
  };
  expect(await leaves()).toContain('packing');
  world.command('loop:mend s7');
  expect(await leaves()).toContain('kettle');
});
