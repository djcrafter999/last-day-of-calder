import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { playCycle } from '../tools/cycle/play.ts';
import { NAMES, Waker } from '../tools/cycle/waker.ts';
import { gather, simulated, watchTown } from './cycle-world.ts';
import { NS } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const MOVABLE = ['pryce_forgery', 'dead_letter', 'ring_found', 'weir_crack'];
/** The test world's first Cycle rolls B, A, B, A for them; seed 19 rolls A, B, A, B. */
const FIRST = ['B', 'A', 'B', 'A'];
const MOVED = 19;
const LOOP_QUESTS = ['s1_millers_debt', 's2_couriers_letter', 's3_widows_lamp', 's4_twins_quarrel', 's5_wardens_shame', 's6_bellringers_fear', 's7_clockmakers_grief', 'the_last_bell', 'side_sedges_rhymes'];

scenario(
  'R33, R34: the same four wakers play a second Cycle to its ending with every movable secret elsewhere; one who trusts the first Cycle finds nothing',
  async (t) => {
    const world = await t.startGame(game);
    const loop = () => world.server.modules.use('loop');
    const flags = () => world.server.modules.use('flags');
    const quests = () => world.server.modules.use('quests');
    const id = (w: Waker) => w.bot.self().id as EntityId;
    const variants = () => MOVABLE.map((s) => loop().variant(s));
    await world.advance({ seconds: 1 });
    const lines: string[] = [];
    const stage = simulated(world, lines);
    const stuck = watchTown(world);
    const crew = await gather(world, stage);
    const four = Object.values(crew);
    expect(variants()).toEqual(FIRST);

    // The first Cycle. Odell joins for its first morning, begins Sedge's Rhymes, leaves at noon and misses the rest.
    const odellFirst = async () => {
      const w = new Waker(await world.bot('odell'), stage);
      await w.talk('tamsin', 'inn_hall', []);
      await w.listen('hal_debt', 'mill_yard', '07:00', '07:30');
      await w.listen('rhyme_letter', 'bridge_mid', '09:10', '10:00');
      await w.talk('sedge', 'bridge_mid', ['Sing me all your rhymes']);
      await w.until('12:00');
      expect(quests().state(id(w), `${NS}side_sedges_rhymes`)).toBe('active');
      w.bot.close();
    };
    await Promise.all([playCycle(stage, crew), odellFirst()]);
    const kept = (w: Waker) => ({ deeds: flags().all(id(w), 'deed.'), titles: flags().all(id(w), 'title.'), endings: flags().get(id(w), 'cycle.endings'), rhymes: quests().log(id(w)).done[`${NS}side_sedges_rhymes`] });
    const before = four.map(kept);
    expect(before.map((k) => k.endings)).toEqual([1, 1, 1, 1]);
    expect(before[1]!.titles).toHaveProperty(['title.rhyme_keeper']);

    // The 48 real hours to the next Cycle are cut short, and its seed is chosen, so that all four secrets move.
    world.command(`loop:cycle new ${MOVED}`);
    await world.advance({ seconds: 3 });
    expect(variants()).toEqual(FIRST.map((v) => (v === 'A' ? 'B' : 'A')));
    expect(loop().state()).toMatchObject({ cycle: 2, loop: 1, mended: [], floodHour: '20:00' });
    expect([loop().board(), loop().today(), loop().warned()]).toEqual([{}, [], []]);
    const odell = new Waker(await world.bot('odell'), stage);
    await world.advance({ seconds: 2 });
    for (const w of [...four, odell]) {
      expect(w.bot.mapId()).toBe(`${NS}calder`);
      for (const prefix of ['memory.', 'today.']) expect(flags().all(id(w), prefix), `${w.name} ${prefix}`).toEqual({});
      expect(w.journal().memories).toEqual([]);
      for (const q of LOOP_QUESTS) expect(quests().state(id(w), `${NS}${q}`), `${w.name} ${q}`).not.toBe('active');
    }
    expect(four.map(kept)).toEqual(before);

    // Odell goes where the four secrets were last Cycle, at last Cycle's hours.
    const odellSecond = async () => {
      await odell.bot.moveTo(116, 38, 0);
      await odell.until('08:50');
      await odell.listen('bram_ring', 'hollis_yard', '10:00', '10:30');
      await odell.go('pike_backroom');
      await odell.until('12:30');
      await odell.until('14:03');
      await odell.approach(NAMES['pryce']!, 'guild_hall');
      expect(odell.has('Hollis ring')).toBe(false);
      await odell.close();
      await odell.go('post_office');
      await odell.until('15:30');
      expect(MOVABLE.map((s) => odell.knows(s))).toEqual([0, 0, 0, 0]);
    };
    const firstLine = lines.length;
    await Promise.all([playCycle(stage, crew), odellSecond()]);

    expect(loop().sealed()).toBe(true);
    for (const w of four) expect(flags().get(id(w), 'cycle.endings'), w.name).toBe(2);
    for (const w of four) expect(Object.keys(flags().all(id(w), 'title.'))).toEqual(expect.arrayContaining(['title.last_bell', 'title.keeper']));
    // Odell stood by in the second Cycle: no ending of theirs, but the mere and its stones.
    expect(flags().get(id(odell), 'cycle.endings')).toBe(0);
    expect(quests().state(id(odell), `${NS}second_morning`)).toBe('active');
    expect(odell.bot.mapId()).toBe(`${NS}calder_mere`);
    for (const s of MOVABLE) expect(four.some((w) => w.knows(s) === 2), `${s} witnessed in its new place`).toBe(true);
    expect(lines.slice(firstLine).filter((l) => l.includes('MISSED'))).toEqual([]);
    expect(stuck).toEqual([]);
  },
  900_000,
);
