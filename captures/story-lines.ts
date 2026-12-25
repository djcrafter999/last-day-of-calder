/**
 * The planned story lines: an overheard scene, Sedge's song after the first
 * mended sorrow, the crowd once the weir is mended, the voice from the tower
 * as the flood starts, and Elias in the belfry on the last evening.
 *
 *   npx flagstone capture captures/story-lines.ts --out data/captures/story-lines --size 1280x720 [--browser <chromium>]
 */
import { capture } from '@flagstone-engine/cli';

const NS = 'last-day-of-calder:';

export const storyLines = capture(async (c) => {
  const me = c.player.name;
  const go = async (time: string, x: number, y: number, floor = 0) => {
    await c.admin(`loop:skip ${time}`);
    await c.admin(`teleport ${me} ${x} ${y} ${floor}`);
    await c.wait(1500);
  };
  const ivy = await c.bot('ivy');
  /** Ivy talks to a townsperson and picks one answer. */
  const answer = async (npc: string, x: number, y: number, text: string) => {
    await c.admin(`teleport ivy ${x} ${y} 0`);
    await c.waitFor(() => ivy.find(npc) !== undefined, { message: `ivy sees ${npc}` });
    for (let i = 0; i < 10; i++) {
      const n = ivy.find(npc)!;
      await ivy.moveTo(n.x + 1, n.y, n.floor, 1);
      if ((await ivy.intent('dialogue:talk', { entity: n.id })).ok) break;
      await c.wait(500);
    }
    await c.wait(300);
    const choices = (ivy.self().components['dialogue:open'] as { choices?: string[] } | undefined)?.choices ?? [];
    const i = choices.findIndex((t) => t.includes(text));
    c.expect(i >= 0, `ivy can answer "${text}": ${JSON.stringify(choices)}`);
    await ivy.intent('dialogue:choose', { choice: i });
  };

  await go('06:04', 39, 33);
  await c.wait(12000);
  await c.shot('overheard', { clip: 'page' });

  for (const m of ['hal_debt', 'pryce_forgery', 'false_date']) await c.admin(`flags:set ivy memory.${m} 2`);
  await c.admin(`quests:start ivy ${NS}s1_millers_debt`);
  await go('16:08', 34, 52);
  await answer('Augustin Pryce', 18, 63, 'cut last month');
  await go('17:02', 34, 52);
  const hal = ivy.find('Hal Corrin')!;
  await answer('Hal Corrin', hal.x + 1, hal.y, "The note's torn");
  await c.waitFor(async () => (await c.admin('loop:state')).includes('s1'), { message: 'S1 is mended' });
  await c.wait(1500);
  await c.shot('sedge-song', { clip: 'page' });

  await c.admin('loop:mend s2');
  await c.admin('loop:mend s5');
  await c.waitFor(() => ivy.find('Hal Corrin') !== undefined);
  await c.admin('teleport ivy 32 47 0');
  await c.waitFor(() => ivy.find('Market folk') !== undefined, { message: 'the crowd' });
  const folk = ivy.find('Market folk')!;
  await c.admin(`teleport ${me} ${folk.x} ${folk.y + 1} 0`);
  await c.wait(1000);
  await c.player.press('KeyE');
  await c.wait(900);
  await c.shot('crowd-weir', { clip: 'page' });

  for (const s of ['s3', 's4', 's6', 's7']) await c.admin(`loop:mend ${s}`);
  await c.admin(`quests:start ${me} ${NS}the_last_bell`);
  await go('19:20', 31, 37, 2);
  await c.player.press('KeyE');
  await c.wait(900);
  await c.shot('elias-belfry', { clip: 'page' });

  await go('20:28', 34, 52);
  await c.wait(7000);
  await c.shot('voice-from-the-tower', { clip: 'page' });
});
