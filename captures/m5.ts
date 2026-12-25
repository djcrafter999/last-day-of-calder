/**
 * M5 captures for the pull request and the recap: the square through the
 * day (06:00, 12:00, 13:00, 18:30) and in the flood, the themed dialogue,
 * journal and board, and the memorial stones at Calder Mere.
 *
 *   npx flagstone capture captures/m5.ts --out data/captures/m5 --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const m5 = capture(async (c) => {
  const me = c.player.name;
  const helper = await c.bot('lamplighter'); // a second player, who also lets us find the townsfolk
  const square = async (time: string, name: string) => {
    await c.admin(`loop:skip ${time}`);
    await c.admin(`teleport ${me} 64 79 0`);
    await c.wait(3500);
    await c.shot(name, { clip: 'page' });
  };
  await c.admin(`teleport ${helper.name} 63 79 0`);
  await c.admin(`teleport ${me} 64 79 0`);
  await c.wait(3000);
  await c.shot('01-square-0600', { clip: 'page' });
  await square('12:00', '02-square-1200');
  await square('13:00', '03-square-1300');

  // The dialogue window: talk to the first townsperson near the square.
  await c.waitFor(() => helper.find('Ada Kemp') !== undefined, { message: 'Ada is in the square at 13:00', timeoutMs: 20000 });
  const ada = helper.find('Ada Kemp');
  if (ada !== undefined) {
    await c.admin(`teleport ${me} ${ada.x - 1} ${ada.y} 0`);
    await c.wait(1500);
    await c.player.click(ada.x, ada.y);
    await c.waitFor(async () => (await c.player.panel('dialogue:window')) !== null, { message: 'the dialogue opens' });
    await c.wait(800);
    await c.shot('04-dialogue', { clip: 'page' });
    await c.admin(`teleport ${me} 56 79 0`); // walking off ends the talk
    await c.wait(1500);
  }

  // The journal (its Town page, after three sorrows are mended) and the Wakers' Board.
  for (const s of ['s1', 's2', 's3']) await c.admin(`loop:mend ${s}`);
  await c.player.press('KeyJ');
  await c.player.press('KeyT');
  await c.player.press('KeyT');
  await c.wait(800);
  await c.shot('05-journal', { clip: 'page' });
  await c.player.press('KeyJ');
  await c.admin('loop:plan Warn the Kemps before the bell, then meet at the weir.');
  await c.admin(`teleport ${me} 45 82 0`);
  await c.wait(1500);
  await c.player.press('KeyB');
  await c.wait(1200);
  await c.shot('06-board', { clip: 'page' });
  await c.player.press('KeyB');
  for (const s of ['s1', 's2', 's3']) await c.admin(`loop:unmend ${s}`);

  // Dusk, and the flood over Low Town (rows 87-104, nearest the river first).
  await square('18:30', '07-square-1830');
  await c.admin('loop:skip 20:00');
  await c.admin(`teleport ${me} 64 90 0`);
  c.record({ fps: 6 });
  await c.wait(44000); // three waves, 10 game minutes (20 real seconds) apart
  await c.shot('08-flood', { clip: 'page' });
  await c.stop('flood');

  // Calder Mere: the stones and the hill bench.
  await c.admin(`teleport ${me} 32 31 0 last-day-of-calder:calder_mere`);
  await c.wait(4000);
  await c.shot('09-mere', { clip: 'page' });
});
