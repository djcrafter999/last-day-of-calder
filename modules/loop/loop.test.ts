import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from './shared.ts';

const game = fileURLToPath(new URL('../..', import.meta.url));

scenario('R1: one game hour is two real minutes and a new world starts at 06:00', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  expect(loop.time()).toBe('06:00');
  await world.advance({ seconds: 120 });
  expect(loop.time()).toBe('07:00');
});

scenario('R9: the loop runs past the flood and resets with nobody online', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  expect(loop.state().loop).toBe(1);
  expect(world.command('loop:skip 20:25').ok).toBe(true);
  expect(loop.phase()).toBe('flood');
  await world.advance({ seconds: 10 });
  expect(loop.state().loop).toBe(2);
  expect(loop.minutes()).toBeLessThan(6 * 60 + 5);
  expect(loop.phase()).toBe('day');
});

scenario('R10: the loop admin commands', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  expect(world.command('loop:state').output).toContain('loop 1');
  expect(world.command('loop:skip 12:00').ok).toBe(true);
  expect(loop.time()).toBe('12:00');
  expect(world.command('loop:skip 05:00').ok).toBe(false);
  expect(world.command('loop:mend s1').ok).toBe(true);
  expect(loop.isMended('s1')).toBe(true);
  expect(loop.floodHour()).toBe('20:30');
  expect(world.command('loop:unmend s1').ok).toBe(true);
  expect(loop.floodHour()).toBe('20:00');
  expect(world.command('loop:reset').ok).toBe(true);
  expect(loop.state().loop).toBe(2);
  expect(loop.time()).toBe('06:00');
});
