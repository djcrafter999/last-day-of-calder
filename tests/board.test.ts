import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario("R18: the first witness's name is pinned on the board, and only theirs", async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  world.command('loop:skip 07:05');
  loop.witness(alice.self().id as EntityId, 'hal_debt');
  loop.witness(bob.self().id as EntityId, 'hal_debt');
  expect(loop.board()).toEqual({ hal_debt: { by: 'alice', loop: 1 } });
  expect(await bob.moveTo(13, 49)).toEqual({ ok: true });
  expect(await bob.intent('loop:board', {})).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  const sent = bob.events().filter((e) => e.name === 'loop:board').at(-1)?.data as { pins: { secret: string; by: string }[] };
  expect(sent.pins.map((p) => [p.secret, p.by])).toEqual([['hal_debt', 'alice']]);
});

scenario('R36: a waker takes a pinned secret to heart at the board, by the panel or the dialogue', async (t) => {
  const world = await t.startGame(game);
  const loop = world.server.modules.use('loop');
  const alice = await world.bot('alice');
  const bob = await world.bot('bob');
  const b = bob.self().id as EntityId;
  world.command('loop:skip 11:05');
  loop.witness(alice.self().id as EntityId, 'pryce_forgery');
  loop.witness(alice.self().id as EntityId, 'rhyme_mill');
  // Far from the board, nothing.
  expect(await bob.moveTo(30, 46)).toEqual({ ok: true });
  expect(await bob.intent('loop:take', { secret: 'pryce_forgery' })).toEqual({ ok: false, code: 'too_far' });
  expect(await bob.moveTo(13, 49)).toEqual({ ok: true });
  expect(await bob.intent('loop:take', { secret: 'pryce_forgery' })).toEqual({ ok: true });
  expect(loop.memory(b, 'pryce_forgery')).toBe(1);
  // The board's dialogue offers the other pinned one, and no longer the one taken.
  const board = bob.find("The Wakers' Board");
  if (board === undefined) throw new Error('no board in sight');
  expect(await bob.intent('dialogue:talk', { entity: board.id })).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  const choices = bob.self().get(OpenDialogue)?.choices ?? [];
  expect(choices.some((c) => c.includes('Sedge'))).toBe(true);
  expect(choices.some((c) => c.includes('Pryce'))).toBe(false);
  const i = choices.findIndex((c) => c.includes('Sedge'));
  expect(await bob.intent('dialogue:choose', { choice: i })).toEqual({ ok: true });
  expect(loop.memory(b, 'rhyme_mill')).toBe(1);
});
