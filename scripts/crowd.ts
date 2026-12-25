import type {} from '@flagstone-engine/npc/shared';
import type { EntityId } from '@flagstone-engine/schema';
import { defineScript, Sprite } from '@flagstone-engine/sim';

/** Each crowd's sprites: its own, then its other colours (art-and-audio.md: 2 kinds x 3 swaps). */
const suffixes = ['', '_b', '_c'];

/**
 * A crowd NPC's `onSpawn`: gives it the colours fewest of its kind in town
 * are wearing, so three neighbours never look alike.
 *
 * Stand-in: the engine has no per-entity tint, so each colour is a sprite of
 * its own (flagstone-engine#15; #85 replaces this once it has one).
 */
export const crowdColours = defineScript<{ npc: EntityId }>('last-day-of-calder:crowd_colours', (ctx, { npc: entity }) => {
  const npc = ctx.use('npc');
  const kind = npc.npcOf(entity);
  const base = kind === undefined ? undefined : npc.npc(kind)?.sprite;
  const sprite = ctx.instance.entities.get(entity, Sprite);
  if (base === undefined || sprite === undefined) return;
  const worn = npc
    .list(ctx.instance)
    .filter((e) => e !== entity && npc.npcOf(e) === kind)
    .map((e) => ctx.instance.entities.get(e, Sprite)?.spriteId);
  const wearing = (id: string) => worn.filter((w) => w === id).length;
  const colours = suffixes.map((s) => base + s);
  const spriteId = colours.reduce((best, c) => (wearing(c) < wearing(best) ? c : best));
  ctx.instance.entities.set(entity, Sprite, { ...sprite, spriteId });
});
