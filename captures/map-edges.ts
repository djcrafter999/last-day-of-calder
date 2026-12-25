/**
 * The edges of the town (#123): the places closest to them, where part of the
 * window used to be black, and the flood by the mill.
 *
 *   npx flagstone capture captures/map-edges.ts --out data/captures/map-edges --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const mapEdges = capture(async (c) => {
  const go = async (name: string, x: number, y: number) => {
    await c.admin(`teleport ${c.player.name} ${x} ${y} 0`);
    await c.wait(1500);
    await c.shot(name, { clip: 'page' });
  };
  await c.wait(2500);
  await c.admin('loop:skip 08:30');
  await go('spillway', 116, 36);
  await go('sluice', 38, 102);
  await go('north-west', 33, 33);
  await go('north', 72, 33);
  await go('south', 64, 126);
  await go('south-west', 33, 125);
  await c.admin('loop:skip 20:21');
  await c.wait(3000);
  await go('sluice-flood', 38, 102);
});
