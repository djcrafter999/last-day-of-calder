import { OpenDialogue } from '@flagstone-engine/dialogue/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { Position } from '@flagstone-engine/sim';
import type { TestWorld } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import type {} from '../modules/loop/shared.ts';
import type {} from '../modules/schedule/shared.ts';

export const NS = 'last-day-of-calder:';
export type Bot = Awaited<ReturnType<TestWorld['bot']>>;

/** Where a townsperson stands now. */
export const whereIs = (world: TestWorld, npc: string) => {
  const e = world.server.modules.use('schedule').entity(`${NS}${npc}`);
  return e === undefined ? undefined : world.instance(`${NS}calder`)?.entities.get(e as EntityId, Position);
};

/** Walks next to a townsperson (following one who is walking) and talks to them; returns the open dialogue. */
export const talkTo = async (world: TestWorld, bot: Bot, npc: string) => {
  for (let attempt = 0; attempt < 12; attempt++) {
    const e = world.server.modules.use('schedule').entity(`${NS}${npc}`);
    const pos = whereIs(world, npc);
    if (e === undefined || pos === undefined) throw new Error(`${npc} is not in town`);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const r = await bot.moveTo(pos.x + dx, pos.y + dy, pos.floor);
      if (r.ok) break;
    }
    const talk = await bot.intent('dialogue:talk', { entity: e });
    if (talk.ok) {
      await world.advance({ ticks: 1 });
      return bot.self().get(OpenDialogue);
    }
  }
  throw new Error(`could not reach ${npc} to talk`);
};

/** The answers of the open dialogue. */
export const choices = (bot: Bot) => bot.self().get(OpenDialogue)?.choices ?? [];

/** Picks the answer containing `text`. */
export const choose = async (world: TestWorld, bot: Bot, text: string) => {
  const i = choices(bot).findIndex((c) => c.includes(text));
  if (i < 0) throw new Error(`no answer "${text}" in ${JSON.stringify(choices(bot))}`);
  expect(await bot.intent('dialogue:choose', { choice: i })).toEqual({ ok: true });
  await world.advance({ ticks: 1 });
  return bot.self().get(OpenDialogue);
};

/** Walks a bot to a place mark (offset by dx, dy), or to the nearest free tile when someone stands there. */
export const goTo = async (world: TestWorld, bot: Bot, place: string, dx = 0, dy = 0) => {
  const p = world.server.modules.use('schedule').place(place);
  if (p === undefined) throw new Error(`no place ${place}`);
  const town = world.instance(`${NS}calder`)!;
  let x = p.x + dx;
  let y = p.y + dy;
  const close = () => bot.self().floor === p.floor && Math.max(Math.abs(bot.self().x - x), Math.abs(bot.self().y - y)) <= 1;
  let r: { ok: boolean } = { ok: false };
  for (let i = 0; i < 6 && !r.ok && !close(); i++) {
    if (i > 0) await world.advance({ seconds: 1 });
    if (town.isOccupied(x, y, p.floor, bot.self().id as EntityId)) {
      const free = town.findFreeTile({ x, y, floor: p.floor });
      if (free !== null && free !== undefined) ({ x, y } = free);
    }
    r = await bot.moveTo(x, y, p.floor);
  }
  expect(r.ok || close(), `walk to ${place}`).toBe(true);
};

/** Walks to a free tile within one of a place mark (a moment's mark); fails if every one is taken. */
export const beside = async (world: TestWorld, bot: Bot, place: string) => {
  const p = world.server.modules.use('schedule').place(place);
  if (p === undefined) throw new Error(`no place ${place}`);
  const near = () => bot.self().floor === p.floor && Math.max(Math.abs(bot.self().x - p.x), Math.abs(bot.self().y - p.y)) <= 1;
  for (let attempt = 0; attempt < 4 && !near(); attempt++) {
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0]] as const) {
      if ((await bot.moveTo(p.x + dx, p.y + dy, p.floor)).ok) break;
    }
    if (!near()) await world.advance({ seconds: 1 });
  }
  expect(near(), `beside ${place}`).toBe(true);
};

/** Teleports a bot to a tile (or beside it, if someone stands there) and waits until it is there. */
export const put = async (world: TestWorld, bot: Bot, x: number, y: number, floor = 0) => {
  world.command(`teleport ${bot.name} ${x} ${y} ${floor}`);
  await bot.waitFor(() => Math.abs(bot.self().x - x) <= 1 && Math.abs(bot.self().y - y) <= 1 && bot.self().floor === floor, { what: `${x},${y}`, timeoutTicks: 200 });
};

/** Seeds whose rolls are all A (pryce_forgery, dead_letter, weir_crack, ring_found) or all B. */
export const SEED_ALL_A = 10;
export const SEED_ALL_B = 15;
