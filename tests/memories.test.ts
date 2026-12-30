import { fileURLToPath } from 'node:url';
import type {} from '@flagstone-engine/flags/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('R16: a heard memory becomes witnessed; the board never lowers a witnessed one', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  const a = alice.self().id as EntityId;
  expect(loop.hear(a, 'hal_debt')).toBe(true);
  expect(loop.memory(a, 'hal_debt')).toBe(1);
  expect(loop.witness(a, 'hal_debt')).toBe(true);
  expect(loop.memory(a, 'hal_debt')).toBe(2);
  expect(loop.hear(a, 'hal_debt')).toBe(false);
  expect(loop.memory(a, 'hal_debt')).toBe(2);
});

scenario('R17, R20: ten real seconds in the mill yard at seven witness hal_debt; nine do not; at 07:40 nothing', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const yard = world.server.modules.use('schedule').place('mill_yard')!;
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const a = alice.self().id as EntityId;
  const b = bob.self().id as EntityId;
  world.command('loop:skip 06:50');
  expect(await alice.moveTo(yard.x - 1, yard.y - 1)).toEqual({ ok: true });
  world.command('loop:skip 07:00');
  await world.advance({ seconds: 9 });
  expect(loop.memory(a, 'hal_debt')).toBe(0);
  await world.advance({ seconds: 1.5 });
  expect(loop.memory(a, 'hal_debt')).toBe(2);
  expect(alice.heard().some((l) => l.text === 'You will remember this: Hal reads a debt note at seven.')).toBe(true);
  expect(alice.events().some((e) => e.name === 'loop:memory')).toBe(true);
  expect(alice.events().some((e) => e.name === 'audio:play' && JSON.stringify(e.data).includes('memory_chime'))).toBe(true);
  world.command('loop:skip 07:40');
  expect(await bob.moveTo(yard.x + 1, yard.y + 1)).toEqual({ ok: true });
  await world.advance({ seconds: 12 });
  expect(loop.memory(b, 'hal_debt')).toBe(0);
});

scenario('R3: a listen area does not witness during the flood', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  expect(await alice.moveTo(72, 94)).toEqual({ ok: true });
  world.command('loop:skip 20:05');
  await world.advance({ seconds: 12 });
  expect(loop.phase()).toBe('flood');
  expect(loop.witness(alice.self().id as EntityId, 'rhyme_lamp')).toBe(false);
  expect(loop.memory(alice.self().id as EntityId, 'rhyme_lamp')).toBe(0);
});
