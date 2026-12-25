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
