import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('Calder starts players on the calder map', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  expect(alice.mapId()).toBe('last-day-of-calder:calder');
});
