import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { type Bot, NS } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const WELCOME = 'You wake in a bed at the Drowsy Heron. Tamsin, the innkeeper, may know what day it is.';
const count = (bot: Bot, text: string) => bot.heard().filter((l) => l.text === text).length;

scenario('R7: a new character is pointed to Tamsin once, at any hour', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  world.command('loop:skip 14:00');
  const alice = await world.bot('alice');
  await world.advance({ seconds: 1 });
  expect(count(alice, WELCOME)).toBe(1);
  world.command('loop:reset');
  await world.advance({ seconds: 1 });
  expect(count(alice, WELCOME)).toBe(1);
  alice.close();
  await world.advance({ seconds: 1 });
  const again = await world.bot('alice');
  await world.advance({ seconds: 1 });
  expect(count(again, WELCOME)).toBe(0);
});

scenario('R4, R34: a new Cycle is announced once to each returning waker, there or not; a newcomer reads only the welcome', async (t) => {
  const world = await t.startGame(game);
  await world.advance({ seconds: 1 });
  const line = 'Cycle 2 has begun. The town has forgotten its mended sorrows, and you your memories. Some secrets may not be where you left them.';
  const same = 'Morning. The same morning. Loop 1.';
  const [alice, bob] = await world.bots('alice', 'bob');
  await world.advance({ seconds: 1 });
  bob!.close();
  await world.advance({ seconds: 2 });
  // A newcomer who arrives after an ending wakes in a bed for the first time as the next Cycle starts.
  world.command('loop:ending');
  await world.advance({ seconds: 30 });
  expect(world.server.modules.use('loop').sealed()).toBe(true);
  const cara = await world.bot('cara');
  await world.advance({ seconds: 1 });
  expect(cara.mapId()).toBe(`${NS}calder_mere`);
  expect(count(cara, WELCOME)).toBe(0);
  world.command('loop:cycle new 19');
  await world.advance({ seconds: 2 });
  expect([count(alice!, `Morning. ${line}`), count(alice!, line), count(alice!, same)]).toEqual([1, 0, 0]);
  expect(count(cara, WELCOME)).toBe(1);
  // Bob comes back two loops later; Dan is new.
  world.command('loop:reset');
  world.command('loop:reset');
  await world.advance({ seconds: 1 });
  expect(count(alice!, 'Morning. The same morning. Loop 3.')).toBe(1);
  const [back, dan] = await world.bots('bob', 'dan');
  await world.advance({ seconds: 1 });
  expect([count(back!, line), count(back!, WELCOME)]).toEqual([1, 0]);
  expect([count(dan!, line), count(dan!, WELCOME)]).toEqual([0, 1]);
  expect(world.server.modules.use('flags').get(back!.self().id as EntityId, 'cycle.seen')).toBe(2);
  back!.close();
  await world.advance({ seconds: 1 });
  const third = await world.bot('bob');
  await world.advance({ seconds: 1 });
  expect(count(third, line)).toBe(0);
});

scenario('R4: players share no tile as they wake: every bed mark is its own', async (t) => {
  const world = await t.startGame(game);
  const beds = [...Array(20).keys()].map((i) => world.server.modules.use('schedule').place(`bed_${i + 1}`)!);
  expect(new Set(beds.map((b) => `${b.x},${b.y},${b.floor}`)).size).toBe(20);
});
