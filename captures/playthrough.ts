/**
 * A bot playthrough of the last day, cut into highlight reels: three
 * headless wakers (bots) and the browser player take the finale from dawn
 * to the ending, with S1-S7 already mended.
 *
 *   npx flagstone capture captures/playthrough.ts --as marlow --out data/captures/playthrough [--webm data/captures/playthrough/run.webm]
 *
 * Reels: dawn at the Drowsy Heron, the clockmaker's ask, warning the
 * miller, the town climbing Rookery Hill, the four marks, the ending.
 */
import { capture } from '@flagstone-engine/cli';

type Bot = Awaited<ReturnType<Parameters<Parameters<typeof capture>[0]>[0]['bot']>>;
const NS = 'last-day-of-calder:';
const FINALE = `${NS}the_last_bell`;

/** Choices of the bot's open dialogue. */
const choices = (bot: Bot): string[] => (bot.self().components['dialogue:open'] as { choices?: string[] } | undefined)?.choices ?? [];

export const playthrough = capture(async (c) => {
  const me = c.player.name;
  const log = (s: string) => console.log(`[playthrough] ${s}`);
  /** Skips the clock to `time` unless it is already past it. */
  const skip = async (time: string) => {
    const now = /(\d\d:\d\d)/.exec(await c.admin('loop:state'))?.[1] ?? '00:00';
    if (now < time) await c.admin(`loop:skip ${time}`);
  };

  /** Walks a bot next to a townsperson it can see, talks, and picks answers containing each text. */
  const talk = async (bot: Bot, npc: string, ...answers: string[]) => {
    await c.waitFor(() => bot.find(npc) !== undefined, { message: `${bot.name} sees ${npc}`, timeoutMs: 20000 });
    let opened = false;
    for (let attempt = 0; attempt < 8 && !opened; attempt++) {
      const n = bot.find(npc)!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if ((await bot.moveTo(n.x + dx, n.y + dy, n.floor, 1)).ok) break;
      }
      opened = (await bot.intent('dialogue:talk', { entity: n.id })).ok;
      if (!opened) await c.wait(700);
    }
    c.expect(opened, `${bot.name} talks to ${npc}`);
    await c.waitFor(() => choices(bot).length > 0, { message: `${npc}'s answers reach ${bot.name}` });
    for (const answer of answers) {
      await c.wait(1200); // let the camera see the talk
      const i = choices(bot).findIndex((t) => t.includes(answer));
      c.expect(i >= 0, `${bot.name} can answer "${answer}" to ${npc}: ${JSON.stringify(choices(bot))}`);
      if (i < 0) return;
      const r = await bot.intent('dialogue:choose', { choice: i });
      c.expect(r.ok, `${bot.name} answers "${answer}"`);
    }
    await c.wait(800);
    await bot.intent('dialogue:close', {});
  };

  /** Teleports a bot, then lets it walk the last tiles in view. */
  const arrive = async (bot: Bot, from: [number, number, number], to: [number, number, number]) => {
    await c.admin(`teleport ${bot.name} ${from[0]} ${from[1]} ${from[2]}`);
    await c.wait(400);
    return bot.moveTo(to[0], to[1], to[2], 4);
  };

  // ---------- Setup: a Cycle where the seven sorrows are already mended ----------
  for (let i = 1; i <= 7; i++) await c.admin(`loop:mend s${i}`);
  const rowan = await c.bot('rowan');
  const ivy = await c.bot('ivy');
  const tobin = await c.bot('tobin');
  const wakers = [rowan, ivy, tobin];
  log(`player ${me} and bots ${wakers.map((b) => b.name).join(', ')} are in town`);
  await c.wait(2500);

  // ---------- Reel 1: dawn at the Drowsy Heron ----------
  // The hall of the Drowsy Heron, by the Wakers' Board (45, 82).
  const heron = { x: 45, y: 84 };
  await c.admin(`teleport ${me} ${heron.x} ${heron.y} 0`);
  for (const [i, b] of wakers.entries()) await c.admin(`teleport ${b.name} ${heron.x - 1 + i} ${heron.y + 2} 0`);
  await c.wait(2000);
  c.record({ fps: 8 });
  await c.wait(800);
  await rowan.say('Morning again. Same bell, same rain clouds.', 'global');
  await c.wait(1600);
  await ivy.say('All seven are mended. Today we can try the last bell.', 'global');
  await c.wait(1600);
  await tobin.say("I'll take the sluice wheel. Ivy, the bridge? Rowan, the hill gate.", 'global');
  await c.wait(1600);
  await c.player.say('I will ring from the belfry. Elias first.');
  await c.wait(1500);
  await c.player.press('KeyB');
  await c.wait(2500);
  await c.shot('01b-wakers-board', { clip: 'page' });
  await c.player.press('KeyB');
  await c.wait(600);
  await Promise.all(wakers.map((b, i) => b.moveTo(heron.x - 1 + i, heron.y + 6, 0, 2)));
  await c.wait(1000);
  await c.stop('01-dawn-at-the-heron');
  await c.shot('01-dawn-at-the-heron', { clip: 'page' });

  // ---------- Reel 2: the clockmaker's ask (06:05, the workshop) ----------
  await skip('06:05');
  await c.admin(`teleport ${me} 69 68 0`);
  await Promise.all([
    arrive(rowan, [66, 70, 0], [68, 67, 0]),
    arrive(ivy, [67, 71, 0], [70, 69, 0]),
    arrive(tobin, [68, 72, 0], [72, 68, 0]),
  ]);
  await c.wait(1500);
  c.record({ fps: 8 });
  for (const b of wakers) await talk(b, 'Elias Marrow', 'You asked for help');
  await c.admin(`quests:start ${me} ${FINALE}`);
  await c.wait(1500);
  await c.stop('02-the-clockmakers-ask');
  const elias = rowan.find('Elias Marrow');
  if (elias !== undefined) {
    await c.admin(`teleport ${me} ${elias.x - 1} ${elias.y} 0`);
    await c.wait(1200);
    await c.player.click(elias.x, elias.y);
    await c.waitFor(async () => (await c.player.panel('dialogue:window')) !== null, { message: "Elias's window opens" });
    await c.wait(800);
    await c.shot('02-the-clockmakers-ask', { clip: 'page' });
    await c.admin(`teleport ${me} 69 72 0`);
    await c.wait(1000);
  }
  for (const b of wakers) log(`${b.name}: ${(await c.admin(`quests:show ${b.name}`)).split('\n').find((l) => l.includes('last_bell')) ?? '(no finale)'}`);

  // ---------- Reel 3: warning the miller (07:05, the mill) ----------
  await skip('07:05');
  await c.wait(4000); // Hal walks from the yard to the mill floor
  const hal = await (async () => {
    for (const [x, y] of [[42, 94], [44, 90], [40, 98]] as const) {
      await c.admin(`teleport ${tobin.name} ${x} ${y} 0`);
      await c.wait(1500);
      if (tobin.find('Hal Corrin') !== undefined) return tobin.find('Hal Corrin');
    }
    return undefined;
  })();
  c.expect(hal !== undefined, 'Tobin finds Hal near the mill');
  if (hal !== undefined) {
    await c.admin(`teleport ${me} ${hal.x + 2} ${hal.y + 2} 0`);
    await c.admin(`teleport ${ivy.name} ${hal.x - 3} ${hal.y + 3} 0`);
    await c.wait(1500);
    c.record({ fps: 8 });
    await talk(tobin, 'Hal Corrin', 'Go up Rookery Hill');
    await talk(ivy, 'Ned Fallow', 'Go up Rookery Hill').catch(() => log('Ned is not by the mill; Ivy skips him'));
    await c.stop('03-warning-the-miller');
    await c.shot('03-warning-the-miller', { clip: 'page' });
  }
  // The rest of the town by word of mouth (the loop's admin warn), up to twelve.
  await c.admin('loop:warn ned maren bram bess osric pip wren tamsin pryce ada lettice gideon');
  log((await c.admin('loop:state')).replace(/\n/g, ' | '));

  // ---------- Reel 4: the town climbs Rookery Hill (18:45 with S6 mended) ----------
  await skip('18:44');
  await c.admin(`teleport ${me} 104 72 0`);
  for (const [i, b] of wakers.entries()) await c.admin(`teleport ${b.name} ${102 + i * 2} 68 0`);
  await c.wait(2500);
  c.record({ fps: 6 });
  await c.wait(30000);
  await c.stop('04-up-rookery-hill');
  await c.shot('04-up-rookery-hill', { clip: 'page' });

  // ---------- Reel 5: the four marks (19:30) ----------
  await skip('19:28');
  await Promise.all([
    arrive(tobin, [44, 102, 0], [40, 103, 0]),
    arrive(ivy, [76, 105, 0], [80, 106, 0]),
    arrive(rowan, [104, 70, 0], [104, 75, 0]),
  ]);
  await c.admin(`teleport ${me} 63 70 2`);
  await c.wait(2000);
  c.record({ fps: 8 });
  await skip('19:30');
  await c.player.say('Holding the belfry. Everyone on your marks?');
  await c.wait(1200);
  await tobin.say('Sluice wheel.', 'global');
  await ivy.say('Old Bridge.', 'global');
  await rowan.say('Hill gate.', 'global');
  let held = false;
  for (let s = 0; s < 15 && !held; s++) {
    await c.wait(1000);
    held = (await c.admin(`quests:show ${me}`)).includes('Stand firm');
  }
  await c.wait(1500);
  await c.stop('05-the-four-marks');
  log(`marks held: ${held}`);
  c.expect(held, 'the four marks are held at 19:30');
  await c.shot('05a-belfry', { clip: 'page' });
  for (const [name, x, y] of [['05b-sluice-wheel', 41, 104], ['05c-old-bridge', 81, 107], ['05d-hill-gate', 105, 76]] as const) {
    await c.admin(`teleport ${me} ${x} ${y} 0`);
    await c.wait(2500);
    await c.shot(name, { clip: 'page' });
  }

  // ---------- Reel 6: the last bell (the ending at 20:30, seen from the hill) ----------
  await c.admin(`teleport ${me} 104 63 0`);
  await c.admin(`teleport ${rowan.name} 103 63 0`);
  await skip('20:28');
  await c.wait(2000);
  c.record({ fps: 6 });
  let sealed = false;
  for (let s = 0; s < 150 && !sealed; s++) {
    await c.wait(1000);
    if (s % 5 === 4) sealed = (await c.admin('loop:state')).includes('sealed');
  }
  await c.wait(3000);
  await c.stop('06-the-last-bell');
  c.expect(sealed, 'the ending plays and seals the town');

  // ---------- Coda: Calder Mere ----------
  await c.wait(3000);
  await c.shot('07-calder-mere', { clip: 'page' });
  for (const b of [rowan, ivy, tobin]) log(`${b.name} on ${b.mapId()}`);
});
