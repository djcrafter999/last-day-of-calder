/**
 * The Tide Bell in the belfry: still, then swinging as an hour tolls (R39).
 *
 *   npx flagstone capture captures/bell.ts --out data/captures/bell --size 640x480 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const bell = capture(async (c) => {
  const me = c.player.name;
  await c.wait(2500);
  await c.admin('loop:mend s6');
  await c.admin('loop:skip 08:57');
  await c.admin(`teleport ${me} 32 41 2`);
  await c.wait(1500);
  c.record({ fps: 5 });
  await c.wait(14000);
  await c.stop('bell-swing');
});
