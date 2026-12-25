/**
 * Greetings that change with the routine stop: Gideon at the ferry, Sedge in the
 * square, Bess at the market, and Hal before and after his debt is torn.
 *
 *   npx flagstone capture captures/greetings.ts --out data/captures/greetings --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

export const greetings = capture(async (c) => {
  const me = c.player.name;
  const scout = await c.bot('scout');
  await c.admin(`quests:start ${me} last-day-of-calder:first_bell`);
  const talk = async (time: string, npc: string, x: number, y: number, shot: string) => {
    await c.admin(`loop:skip ${time}`);
    await c.admin(`teleport scout ${x} ${y} 0`);
    await c.waitFor(() => scout.find(npc) !== undefined, { message: `scout sees ${npc}` });
    const n = scout.find(npc)!;
    await c.admin('teleport scout 64 54 0');
    await c.admin(`teleport ${me} ${n.x} ${n.y + 1} 0`);
    await c.wait(1200);
    await c.player.press('KeyE');
    await c.wait(800);
    await c.shot(shot, { clip: 'page' });
  };
  await talk('07:45', 'Hal Corrin', 46, 92, 'hal-0745');
  await talk('09:00', 'Bess Hollis', 60, 86, 'bess-0900');
  await talk('13:20', 'Gideon Vane', 96, 100, 'gideon-1320');
  await talk('17:20', 'Old Sedge', 66, 84, 'sedge-1720');
  await c.admin('loop:reset');
  await c.admin('loop:mend s1');
  await c.wait(1000);
  await talk('07:45', 'Hal Corrin', 46, 92, 'hal-0745-mended');
});
