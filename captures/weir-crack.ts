/**
 * The weir at eight in the two places its secret can be (#133): the crack in
 * the weir (seed 10) and in its old footing by the lodge (seed 15).
 *
 *   npx flagstone capture captures/weir-crack.ts --out data/captures/weir-crack --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const weirCrack = capture(async (c) => {
  const me = c.player.name;
  for (const [name, seed, x, y] of [['weir', 10, 116, 38], ['footing', 15, 111, 40]] as const) {
    await c.admin(`loop:cycle new ${seed}`);
    await c.admin('loop:skip 08:02');
    await c.admin(`teleport ${me} ${x} ${y} 0`);
    await c.wait(3000);
    await c.shot(name, { clip: 'page' });
  }
});
