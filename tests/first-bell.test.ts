import { fileURLToPath } from 'node:url';
import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type {} from '@flagstone-engine/quests/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const NS = 'last-day-of-calder:';
type Bot = Awaited<ReturnType<TestWorld['bot']>>;

const talkTo = async (world: TestWorld, bot: Bot, npc: string) => {
  const e = world.server.modules.use('schedule').entity(`${NS}${npc}`);
  if (e === undefined) throw new Error(`${npc} is not in town`);
  const pos = world.instance(`${NS}calder`)?.entities.get(e as EntityId, (await import('@flagstone-engine/sim')).Position);
  if (pos === undefined) throw new Error('no position');
  const r = await bot.moveTo(pos.x + 1, pos.y);
  if (!r.ok) await bot.moveTo(pos.x, pos.y + 1);
  expect(await bot.intent('dialogue:talk', { entity: e })).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  return bot.self().get(OpenDialogue);
};

scenario('R37: a newcomer talking to Tamsin at 14:00 gets first_bell and hears the hour', async (t) => {
  const world = await t.startGame(game);
  world.command('loop:skip 14:00');
  const alice = await world.bot('alice');
  await world.advance({ seconds: 1 });
  const open = await talkTo(world, alice, 'tamsin');
  expect(open?.text).toContain('Have we met?');
  expect(world.server.modules.use('quests').state(alice.self().id as EntityId, `${NS}first_bell`)).toBe('active');
  expect(alice.heard().some((l) => l.text.includes("It's 14:0") && l.text.includes('0 of seven'))).toBe(true);
});

scenario(
  'first_bell: board, a memory, the dusk, waking again and Tamsin, over two loops',
  async (t) => {
    const world = await t.startGame(game);
    const quests = world.server.modules.use('quests');
    const loop = world.server.modules.use('loop');
    const schedule = world.server.modules.use('schedule');
    world.command('loop:skip 06:30');
    const alice = await world.bot('alice');
    const a = alice.self().id as EntityId;
    await world.advance({ seconds: 1 });
    await talkTo(world, alice, 'tamsin');
    await alice.intent('dialogue:close', {});
    expect(alice.heard().some((l) => l.text.includes('Something to listen for: Elias gives Ned a letter'))).toBe(true);
    // 1. The board.
    expect(await alice.moveTo(45, 81)).toEqual({ ok: true });
    expect(await alice.intent('loop:board', {})).toEqual({ ok: true });
    // 2. Hal in the yard at seven.
    const yard = schedule.place('mill_yard')!;
    expect(await alice.moveTo(yard.x - 1, yard.y - 1)).toEqual({ ok: true });
    world.command('loop:skip 07:00');
    await world.advance({ seconds: 11 });
    expect(loop.memory(a, 'hal_debt')).toBe(2);
    // 3. The dusk from the square.
    world.command('loop:skip 19:00');
    expect(await alice.moveTo(64, 79)).toEqual({ ok: true });
    await world.advance({ seconds: 2 });
    // 4. The flood and waking again.
    world.command('loop:skip 20:25');
    await world.advance({ seconds: 12 });
    expect(loop.state().loop).toBe(2);
    expect(quests.state(a, `${NS}first_bell`)).toBe('active');
    // 5. Tell Tamsin.
    world.command('loop:skip 06:30');
    await world.advance({ seconds: 1 });
    const open = await talkTo(world, alice, 'tamsin');
    expect(open?.text).toContain("You've that look again");
    expect(quests.state(a, `${NS}first_bell`)).toBe('done');
    expect(loop.memory(a, 'tamsin_dejavu')).toBe(2);
  },
  60_000,
);
