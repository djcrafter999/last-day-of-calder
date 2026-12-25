import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const FLOOD_WATER = 14;

scenario('R2: the flood starts at 20:00, and at 20:30 once S1 is mended', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  world.command('loop:skip 19:59');
  await world.advance({ seconds: 1 });
  expect(loop.phase()).toBe('day');
  await world.advance({ seconds: 2 });
  expect(loop.phase()).toBe('flood');
  world.command('loop:reset');
  world.command('loop:mend s1');
  world.command('loop:skip 20:29');
  await world.advance({ seconds: 1 });
  expect(loop.phase()).toBe('day');
  await world.advance({ seconds: 2 });
  expect(loop.phase()).toBe('flood');
});

scenario('R3: three waves of walkable water rise at +0, +10 and +20 minutes, and drain at the reset', async (t) => {
  const world = await t.startGame(game);
  const town = () => world.instance('last-day-of-calder:calder');
  const water = (y: number) => town()?.tileAt(52, y, 0, 'ground') === FLOOD_WATER;
  world.command('loop:skip 19:59');
  await world.advance({ seconds: 4 }); // 20:01
  expect([water(100), water(94), water(89)]).toEqual([true, false, false]);
  expect(world.server.modules.use('npc').list(town()!).some((e) => world.server.modules.use('npc').npcOf(e) === 'last-day-of-calder:drowned_clockmaker')).toBe(true);
  await world.advance({ seconds: 20 }); // 20:11
  expect([water(100), water(94), water(89)]).toEqual([true, true, false]);
  const alice = await world.bot('alice');
  expect(await alice.moveTo(52, 100)).toEqual({ ok: true }); // water is walkable
  await world.advance({ seconds: 20 }); // 20:21
  expect([water(100), water(94), water(89)]).toEqual([true, true, true]);
  await world.advance({ seconds: 20 }); // 20:31: the reset
  expect([water(100), water(94), water(89)]).toEqual([false, false, false]);
  expect(town()?.tileOverrides()).toEqual([]);
});
