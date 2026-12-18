import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

type Bot = Awaited<ReturnType<Awaited<ReturnType<Parameters<Parameters<typeof scenario>[1]>[0]['startGame']>>['bot']>>;
const sounds = (bot: Bot) =>
  bot
    .events()
    .filter((e) => e.name === 'audio:play')
    .map((e) => (e.data as { id: string }).id.replace('last-day-of-calder:', ''));

scenario('R39: the bell tolls at six, clunks every later hour, and tolls again once S6 is mended', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  world.command('loop:reset');
  await world.advance({ seconds: 2 });
  expect(sounds(alice)).toContain('bell_toll');
  world.command('loop:skip 06:59');
  await world.advance({ seconds: 4 });
  expect(sounds(alice).filter((s) => s.startsWith('bell_'))).toEqual(['bell_toll', 'bell_clunk']);
  world.command('loop:mend s6');
  world.command('loop:skip 07:59');
  await world.advance({ seconds: 4 });
  expect(sounds(alice).filter((s) => s.startsWith('bell_'))).toEqual(['bell_toll', 'bell_clunk', 'bell_toll']);
});

scenario('R38: the warning chime plays at seven in the evening', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  world.command('loop:skip 18:59');
  await world.advance({ seconds: 4 });
  expect(sounds(alice)).toContain('warning_chime');
});
