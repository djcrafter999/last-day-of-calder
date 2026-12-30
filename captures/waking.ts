/**
 * What waking says, and a doorway with somebody in it: a new character's first
 * line (#134), the first morning of a new Cycle (#135), and players walking
 * through one who stands in the workshop's only door (#132).
 *
 *   npx flagstone capture captures/waking.ts --out data/captures/waking --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const waking = capture(async (c) => {
  await c.wait(3000);
  await c.shot('newcomer', { clip: 'page' });
  await c.admin('loop:cycle new 19');
  await c.wait(2500);
  await c.shot('new-cycle', { clip: 'page' });

  const door = await c.bot('piper');
  const walker = await c.bot('rowan');
  // From inside, so that the roof is up.
  await c.admin(`teleport ${c.player.name} 69 66 0`);
  await c.admin('teleport piper 71 67 0');
  await c.admin('teleport rowan 71 65 0');
  await c.wait(1500);
  await door.moveTo(71, 67, 0);
  await c.wait(1500);
  c.record({ fps: 5 });
  await c.wait(800);
  await walker.moveTo(71, 71, 0);
  await c.wait(1200);
  await c.stop('doorway');
  if (walker.self().y !== 71) throw new Error('rowan did not get out of the workshop');
  await c.shot('doorway-after', { clip: 'page' });
});
