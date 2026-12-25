import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { scenario } from '@flagstone-engine/testkit';
import { expect, test } from 'vitest';
import { onPanelOpen } from '../modules/loop/panels.ts';
import { AMBIENT, musicFor, nearestAmbient } from '../modules/loop/shared.ts';
import { put } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const content = fileURLToPath(new URL('../content/', import.meta.url));
const json = (path: string) => JSON.parse(fs.readFileSync(content + path, 'utf8'));

type Bot = Awaited<ReturnType<Awaited<ReturnType<Parameters<Parameters<typeof scenario>[1]>[0]['startGame']>>['bot']>>;
const sounds = (bot: Bot) =>
  bot
    .events()
    .filter((e) => e.name === 'audio:play')
    .map((e) => (e.data as { id: string }).id.replace('last-day-of-calder:', ''));

// #60: every sound the game plays is a real file, synthesized by sound-scripts/.
test('sound: every sound and music cue has its file', () => {
  const ids = fs.readdirSync(content + 'sounds').filter((f) => f.endsWith('.json'));
  expect(ids.length).toBe(21);
  for (const f of ids) {
    const s = json(`sounds/${f}`);
    expect(s.file, f).toMatch(/\.ogg$/);
    expect(fs.existsSync(content + 'sounds/' + s.file), s.file).toBe(true);
  }
});

// #61: the music changes at 09:00, 13:00, 17:00 and the flood (the loop client plays musicFor).
test('sound: the phase music changes at 09:00, 13:00, 17:00 and the flood', () => {
  const at = (h: number, m = 0) => musicFor(h * 60 + m, 'day');
  expect([at(6), at(8, 59), at(9), at(12, 59), at(13), at(16, 59), at(17), at(19, 59)]).toEqual([
    'music_dawn', 'music_dawn', 'music_morning', 'music_morning', 'music_afternoon', 'music_afternoon', 'music_dusk', 'music_dusk',
  ]);
  expect(musicFor(20 * 60 + 5, 'flood')).toBe('music_flood');
  for (const cue of ['dawn', 'morning', 'afternoon', 'dusk', 'flood', 'ending', 'mere']) expect(json(`sounds/music_${cue}.json`).channel).toBe('music');
  expect(json('maps/calder_mere/map.json').properties.music).toBe('last-day-of-calder:music_mere');
});

test('sound: ambience is heard near the river, the mill and the square, not across town', () => {
  const by = (s: string) => AMBIENT.find((a) => a.sound === s)!;
  expect(nearestAmbient(by('river'), 48, 70).distance).toBeLessThanOrEqual(2); // the Old Bridge
  expect(nearestAmbient(by('mill_wheel'), 5, 70).distance).toBeLessThan(12); // the millrace
  expect(nearestAmbient(by('crowd_murmur'), 32, 46).distance).toBe(0); // the square
  expect(nearestAmbient(by('crowd_murmur'), 84, 9).distance).toBeGreaterThan(14); // not at the weir
  for (const a of AMBIENT) expect(json(`sounds/${a.sound}.json`)).toMatchObject({ positional: true, channel: 'ambient' });
});

scenario('sound: the hour bell is heard at the far marks of town, upstairs and down', async (t) => {
  expect(json('sounds/bell_toll.json').positional).toBe(false);
  const world = await t.startGame(game);
  const schedule = world.server.modules.use('schedule');
  const far = ['weir_bank', 'millrace', 'belfry', 'bridge_mid', 'mill_floor', 'inn_hall'];
  const bots: Bot[] = [];
  for (const [i, place] of far.entries()) {
    const at = schedule.place(place);
    if (at === undefined) throw new Error(`no mark ${place}`);
    const bot = await world.bot(`listener${i}`);
    await put(world, bot, at.x, at.y, at.floor);
    bots.push(bot);
  }
  world.command('loop:skip 08:59');
  await world.advance({ seconds: 4 });
  world.command('loop:mend s6'); // the bell rings true once the bellringer's fear is mended
  world.command('loop:skip 09:59');
  await world.advance({ seconds: 4 });
  for (const [i, bot] of bots.entries()) expect(sounds(bot), far[i]).toContain('bell_toll');
});

test('sound: the journal turns a page each time it opens, not at load, while open or on closing', () => {
  const panel = { isOpen: false };
  let turns = 0;
  const frame = onPanelOpen(panel, () => turns++);
  const show = (isOpen: boolean) => {
    panel.isOpen = isOpen;
    frame();
    frame();
    return turns;
  };
  expect([show(false), show(true), show(false), show(true), show(false)]).toEqual([0, 1, 1, 2, 2]);
});
