/**
 * The town and interior art (#105): the same stops every time, so a run
 * before a change and one after it can be compared side by side.
 *
 *   npx flagstone capture captures/town-art.ts --out data/captures/town-art --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

/** Name, x, y, floor. */
const STOPS: [string, number, number, number][] = [
  ['01-square', 64, 79, 0],
  ['02-market', 62, 84, 0],
  ['03-inn-outside', 55, 82, 0],
  ['04-high-street', 64, 73, 0],
  ['05-chapel-outside', 86, 76, 0],
  ['06-post-office-outside', 71, 86, 0],
  ['07-low-lane', 72, 99, 0],
  ['08-hollis-yard', 90, 96, 0],
  ['09-mill-outside', 47, 97, 0],
  ['10-sluice', 41, 101, 0],
  ['11-bridge', 80, 103, 0],
  ['12-ferry', 96, 100, 0],
  ['13-weir', 116, 41, 0],
  ['14-hill-gate', 104, 76, 0],
  ['20-inn-hall', 46, 80, 0],
  ['21-inn-rooms', 46, 80, 1],
  ['22-workshop', 71, 66, 0],
  ['23-guild-hall', 57, 66, 0],
  ['24-guild-office', 57, 65, 1],
  ['25-post-office', 75, 84, 0],
  ['26-mill', 40, 95, 0],
  ['27-pike', 72, 94, 0],
  ['28-tully-house', 85, 94, 0],
  ['29-chapel', 86, 72, 0],
  ['30-chapel-loft', 86, 71, 1],
  ['31-ferry-hut', 100, 97, 0],
  ['32-lodge', 110, 46, 0],
  ['33-ringing-chamber', 64, 70, 1],
  ['34-belfry', 64, 70, 2],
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
  await c.admin(`teleport ${c.player.name} 64 79 0`);
  await c.wait(3500);
  await c.shot('40-square-dusk', { clip: 'page' });
});
