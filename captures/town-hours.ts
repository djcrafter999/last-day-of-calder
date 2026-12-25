/**
 * What the town shows at its hours: the weir weeping at eight and broken at
 * six (#117), Biscuit asleep in the loft (#116), and the quest tracker with
 * Second Morning left open, in Calder and on the mere (#121).
 *
 *   npx flagstone capture captures/town-hours.ts --out data/captures/town-hours --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const townHours = capture(async (c) => {
  const me = c.player.name;
  const go = async (time: string | null, x: number, y: number, floor: number, map = 'calder') => {
    if (time !== null) await c.admin(`loop:skip ${time}`);
    await c.admin(`teleport ${me} ${x} ${y} ${floor} last-day-of-calder:${map}`);
    await c.wait(1500);
  };
  await c.wait(2500);
  await go('08:05', 116, 38, 0);
  await c.shot('weir-0805', { clip: 'page' });
  await go('14:05', 87, 71, 1);
  await c.shot('loft-1405', { clip: 'page' });
  await go('17:57', 116, 36, 0);
  await c.shot('weir-1757', { clip: 'page' });
  c.record({ fps: 5 });
  await c.wait(9000);
  await c.stop('weir-breaks');
  await c.shot('weir-1801', { clip: 'page' });
  await c.admin('loop:reset');
  await c.wait(1000);
  await c.admin(`quests:start ${me} last-day-of-calder:second_morning`);
  await go('06:30', 64, 82, 0);
  await c.shot('tracker-only-second-morning', { clip: 'page' });
  await c.admin(`quests:start ${me} last-day-of-calder:first_bell`);
  await c.wait(800);
  await c.shot('tracker-calder', { clip: 'page' });
  await go(null, 32, 34, 0, 'calder_mere');
  await c.shot('tracker-mere', { clip: 'page' });
});
