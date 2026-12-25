/**
 * The town and interior art (#105): the same stops every time, so a run
 * before a change and one after it can be compared side by side.
 *
 *   npx flagstone capture captures/town-art.ts --out data/captures/town-art --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

/** Name, x, y, floor. */
const STOPS: [string, number, number, number][] = [
  ['01-square', 32, 47, 0],
  ['02-market', 30, 52, 0],
  ['03-inn-outside', 23, 50, 0],
  ['04-high-street', 32, 41, 0],
  ['05-chapel-outside', 54, 44, 0],
  ['06-post-office-outside', 39, 54, 0],
  ['07-low-lane', 40, 67, 0],
  ['08-hollis-yard', 58, 64, 0],
  ['09-mill-outside', 15, 65, 0],
  ['10-sluice', 9, 69, 0],
  ['11-bridge', 48, 71, 0],
  ['12-ferry', 64, 68, 0],
  ['13-weir', 84, 9, 0],
  ['14-hill-gate', 72, 44, 0],
  ['20-inn-hall', 14, 48, 0],
  ['21-inn-rooms', 14, 48, 1],
  ['22-workshop', 39, 34, 0],
  ['23-guild-hall', 25, 34, 0],
  ['24-guild-office', 25, 33, 1],
  ['25-post-office', 43, 52, 0],
  ['26-mill', 8, 63, 0],
  ['27-pike', 40, 62, 0],
  ['28-tully-house', 53, 62, 0],
  ['29-chapel', 54, 40, 0],
  ['30-chapel-loft', 54, 39, 1],
  ['31-ferry-hut', 68, 65, 0],
  ['32-lodge', 78, 14, 0],
  ['33-ringing-chamber', 32, 38, 1],
  ['34-belfry', 32, 38, 2],
];

export const townArt = capture(async (c) => {
  await c.wait(2500);
  for (const [name, x, y, floor] of STOPS) {
    await c.admin(`teleport ${c.player.name} ${x} ${y} ${floor}`);
    await c.wait(1100);
    await c.shot(name, { clip: 'page' });
  }
  // Dusk in the square, for the light on roofs and windows.
  await c.admin('loop:skip 19:10');
  await c.admin(`teleport ${c.player.name} 32 47 0`);
  await c.wait(3500);
  await c.shot('40-square-dusk', { clip: 'page' });
});
