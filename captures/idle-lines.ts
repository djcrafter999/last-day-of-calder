/**
 * Idle lines over townsfolk's heads: the square, the crowded Pike and the
 * Old Bridge, with a reel of the Pike.
 *
 *   npx flagstone capture captures/idle-lines.ts --out data/captures/idle --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const idleLines = capture(async (c) => {
  const me = c.player.name;
  /** The clock first, then the player: the line seen is the one for that hour. */
  const go = async (time: string, x: number, y: number) => {
    await c.admin(`loop:skip ${time}`);
    await c.wait(500);
    await c.admin(`teleport ${me} ${x} ${y} 0`);
    await c.wait(1800);
  };
  /** Waits out idleGapMs on the empty north road, where nobody speaks. */
  const nextLine = async () => {
    await c.admin(`teleport ${me} 64 54 0`);
    await c.wait(12500);
  };
  await go('07:00', 49, 95);
  await c.shot('idle-yard', { clip: 'page' });
  await nextLine();
  await go('09:10', 65, 80);
  await c.shot('idle-square', { clip: 'page' });
  await nextLine();
  await go('15:50', 80, 107);
  await c.shot('idle-bridge', { clip: 'page' });
  await nextLine();
  c.record({ fps: 5 });
  await go('17:30', 72, 95);
  await c.shot('idle-pike', { clip: 'page' });
  await c.wait(18000);
  await c.stop('idle-pike');
});
