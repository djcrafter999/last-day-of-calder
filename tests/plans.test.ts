import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { BoardSent } from '../modules/loop/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('R35: two plans from one player leave the second; 121 characters are refused; the reset clears plans; /hour tells the time', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  await world.advance({ seconds: 1 });
  expect((await alice.command('/loop:plan Sluice at five with Hal')).ok).toBe(true);
  expect((await alice.command('/loop:plan Bridge at noon, then the ferry')).ok).toBe(true);
  expect((await alice.command(`/loop:plan ${'x'.repeat(121)}`)).ok).toBe(false);
  await world.advance({ ticks: 2 });
  expect(bob.heard().some((l) => l.text === 'alice plans: Bridge at noon, then the ferry')).toBe(true);
  expect(await alice.moveTo(45, 81)).toEqual({ ok: true });
  expect(await alice.intent('loop:board', {})).toEqual({ ok: true });
  await world.advance({ ticks: 2 });
  const board = () => [...alice.events()].reverse().find((e) => e.name === BoardSent.name)?.data as { plans: { name: string; text: string }[] };
  expect(board().plans).toEqual([{ name: 'alice', text: 'Bridge at noon, then the ferry' }]);
  world.command('loop:reset');
  await world.advance({ seconds: 3 });
  expect(await alice.moveTo(45, 81)).toEqual({ ok: true });
  expect(await alice.intent('loop:board', {})).toEqual({ ok: true });
  await world.advance({ ticks: 2 });
  expect(board().plans).toEqual([]);
  const hour = await alice.command('/loop:hour');
  expect(hour.output).toMatch(/^It is 06:\d\d, loop 2\. The flood comes at 20:00\.$/);
});

scenario('R36: a new plan updates an open board panel without opening closed ones', async (t) => {
  const world = await t.startGame(game);
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  await world.advance({ seconds: 1 });
  expect((await bob.command('/loop:plan Sluice at five')).ok).toBe(true);
  await world.advance({ ticks: 2 });
  const last = [...alice.events()].reverse().find((e) => e.name === BoardSent.name)?.data as { plans: unknown[]; open: boolean };
  expect(last).toMatchObject({ open: false, plans: [{ name: 'bob', text: 'Sluice at five' }] });
});
