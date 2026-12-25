import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { Position, Sprite } from '@flagstone-engine/sim';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { NS } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

scenario('Crowds: three market folk and three Low Town neighbours wander, after boot and after a reset, with a line for the hour', async (t) => {
  const world = await t.startGame(game);
  const npc = world.server.modules.use('npc');
  const town = () => world.instance(`${NS}calder`)!;
  const crowd = (id: string) => npc.list(town()).filter((e) => npc.npcOf(e) === `${NS}${id}`);
  await world.advance({ seconds: 3 });
  expect(crowd('crowd_market')).toHaveLength(3);
  expect(crowd('crowd_lowtown')).toHaveLength(3);
  const before = crowd('crowd_market').map((e) => ({ ...town().entities.get(e, Position)! }));
  await world.advance({ seconds: 30 });
  const after = crowd('crowd_market').map((e) => town().entities.get(e, Position)!);
  expect(after.some((p, i) => p.x !== before[i]?.x || p.y !== before[i]?.y)).toBe(true);
  world.command('loop:reset');
  await world.advance({ seconds: 3 });
  expect(crowd('crowd_market')).toHaveLength(3);
  expect(crowd('crowd_lowtown')).toHaveLength(3);
  // A line for the hour.
  world.command('loop:skip 09:00');
  const alice = await world.bot('alice');
  await world.advance({ seconds: 1 });
  const one = crowd('crowd_market')[0] as EntityId;
  for (let i = 0; i < 20; i++) {
    const p = town().entities.get(one, Position)!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if ((await alice.moveTo(p.x + dx, p.y + dy)).ok) break;
    if ((await alice.intent('dialogue:talk', { entity: one })).ok) break;
    await world.advance({ seconds: 1 });
  }
  await world.advance({ ticks: 1 });
  expect(alice.self().get(OpenDialogue)?.text).toContain('Apples, onions');
});

scenario('Crowds: the three of each kind wear three different colours, after boot and after a reset', async (t) => {
  const world = await t.startGame(game);
  const npc = world.server.modules.use('npc');
  const town = () => world.instance(`${NS}calder`)!;
  const colours = (id: string) =>
    npc
      .list(town())
      .filter((e) => npc.npcOf(e) === `${NS}${id}`)
      .map((e) => town().entities.get(e, Sprite)?.spriteId)
      .sort();
  const all = (id: string) => ['', '_b', '_c'].map((s) => `${NS}${id}${s}`);
  await world.advance({ seconds: 3 });
  for (const id of ['crowd_market', 'crowd_lowtown']) expect(colours(id)).toEqual(all(id));
  world.command('loop:reset');
  await world.advance({ seconds: 3 });
  for (const id of ['crowd_market', 'crowd_lowtown']) expect(colours(id)).toEqual(all(id));
});
