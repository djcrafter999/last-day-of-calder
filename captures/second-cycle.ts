/**
 * What a newcomer, a waker alone and a waker in a later Cycle see: the first
 * minute of a player who joins at two in the afternoon, the quest tracker
 * asking for a second waker, and the weir at eight from both places its
 * secret can be.
 *
 *   npx flagstone capture captures/second-cycle.ts --out data/captures/second-cycle --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

const NS = 'last-day-of-calder:';
export const second = capture(async (c) => {
  const me = c.player.name;
  const shot = async (name: string, wait = 2500) => {
    await c.wait(wait);
    await c.shot(name, { clip: 'page' });
  };
  // The weir's stone at eight: seen from the east end of the bank, then from the west end.
  await c.admin('loop:cycle new 15');
  await c.admin('loop:skip 08:02');
  await c.admin(`teleport ${me} 116 38 0`);
  await shot('01-weir-east');
  await c.admin(`teleport ${me} 111 40 0`);
  await shot('02-weir-west');

  // Two in the afternoon, in bed at the inn: all a newcomer has to go on.
  await c.admin('loop:skip 14:00');
  await c.admin(`teleport ${me} 46 76 1`);
  await shot('03-newcomer');

  // The three sorrows one waker cannot mend alone.
  for (const f of ['memory.bess_truth', 'memory.ring_found', 'memory.osric_repairs', 'memory.bell_jammed', 'today.pip_trust']) await c.admin(`flags:set ${me} ${f} 2`);
  for (const q of ['s4_twins_quarrel', 's5_wardens_shame']) await c.admin(`quests:start ${me} ${NS}${q}`);
  await c.admin('loop:skip 15:58');
  await c.admin(`teleport ${me} 80 104 0`);
  await shot('04-tracker');
});
