import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { playCycle } from '../tools/cycle/play.ts';
import { type Stage, Waker, at } from '../tools/cycle/waker.ts';
import { gather, simulated, watchTown } from './cycle-world.ts';
import { NS } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));

/** Waits for an hour of a loop to come. */
const comes = async (stage: Stage, loop: number, time: string) => {
  while (stage.loop() < loop || stage.now() < at(time)) await stage.seconds(1);
};
const FIRST_BELL = `${NS}first_bell`;

scenario(
  'R7, R37: newcomers join a Cycle four wakers are playing: one on day 3 follows the first bell and rings the last one; one joins in the flood, one on the last evening, one as the town ends',
  async (t) => {
    const world = await t.startGame(game);
    await world.advance({ seconds: 1 });
    const lines: string[] = [];
    const stage = simulated(world, lines);
    const stuck = watchTown(world);
    const crew = await gather(world, stage);
    const quests = () => world.server.modules.use('quests');
    const flags = () => world.server.modules.use('flags');
    const id = (w: Waker) => w.bot.self().id as EntityId;
    const task = (w: Waker) => quests().objectives(id(w), FIRST_BELL)[0]?.text;
    const news = (w: Waker) => w.seen.filter((e) => e.name === 'chat:line').map((e) => String((e.data as { text?: string }).text)).findLast((l) => l.startsWith('Tamsin Reed: "It\'s'));
    const join = async (name: string) => {
      const w = new Waker(await world.bot(name), stage);
      await world.advance({ seconds: 2 });
      return w;
    };

    /** Piper: two in the afternoon of day 3. */
    const piper = async () => {
      await comes(stage, 3, '14:00');
      const w = await join('piper');
      await w.talk('tamsin', 'inn_hall', []);
      expect(task(w)).toBe('Read the board');
      await w.board();
      expect(task(w)).toBe('Remember something');
      expect(w.journal().memories.length).toBeGreaterThan(25);
      await w.talk('tamsin', 'inn_hall', []);
      const lead = / \(([a-z_ ]+), from (\d\d:\d\d)\)$/.exec(news(w) ?? '');
      expect(lead).not.toBeNull();
      const [, place, from] = lead!;
      await w.go(place!.replace(/ /g, '_'));
      await w.until(from!);
      await stage.seconds(14);
      expect(task(w)).toBe('Watch the dusk');
      await w.until('19:02');
      await w.go('square', 3);
      await stage.seconds(2);
      await stage.nextLoop('piper');
      expect(task(w)).toBe('Talk to Tamsin');
      // Day 4: Tamsin, a sorrow of their own, and a stray cat.
      await w.talk('tamsin', 'inn_hall', []);
      expect(quests().state(id(w), FIRST_BELL)).toBe('done');
      await w.until('06:31');
      await w.talk('tamsin', 'inn_hall', ['Elias and Wren again?', 'really fighting about']);
      await w.until('14:05');
      await w.talk('ada', 'square', ["I'll look for him."]);
      await w.talk('ada', undefined, ["Biscuit's asleep"]);
      await stage.nextLoop('piper');
      // Day 5: the finale with the four.
      await w.talk('elias', 'workshop', ['You asked for help', 'Continue']);
      await w.bot.moveTo(71, 67, 0); // just inside the workshop's only door, where a waker once shut everyone in (#132)
      await w.until('19:30');
      await w.go('rookery_hill', 6);
      await w.waitFor('Calder Mere', () => w.bot.mapId() === `${NS}calder_mere`, 400);
      return w;
    };
    /** Fenn: in the flood of day 2. */
    const fenn = async () => {
      await comes(stage, 2, '20:35');
      const w = await join('fenn');
      await w.talk('tamsin', 'inn_door', []);
      expect(news(w)).toContain('by the tower');
      if (stage.loop() === 2) await stage.nextLoop('fenn');
      await w.talk('tamsin', 'inn_hall', []);
      // The first bell goes on from where the flood cut it short, with a secret still to come today.
      expect(news(w)).toContain('Something to listen for');
      expect(task(w)).toBe('Read the board');
      return w;
    };
    /** Gwen: seven on the last evening, too late for the finale. Holt: while the ending plays. */
    const gwen = async () => {
      await comes(stage, 5, '19:05');
      const w = await join('gwen');
      // Tamsin was warned, and is on her way up the hill: nobody is left at the inn to greet a newcomer.
      expect(w.bot.find('Tamsin Reed')).toBeUndefined();
      return w;
    };
    const holt = async (w: TestWorld) => {
      while (!w.server.modules.use('loop').ending()) await stage.seconds(1);
      await stage.seconds(12);
      const h = await join('holt');
      return h;
    };
    const [, p, f, g, h] = await Promise.all([playCycle(stage, crew), piper(), fenn(), gwen(), holt(world)]);
    for (const w of [p, f, g, h]) {
      await w.waitFor('Calder Mere', () => w.bot.mapId() === `${NS}calder_mere`, 60);
      expect(quests().state(id(w), `${NS}second_morning`), w.name).toBe('active');
    }
    // Piper rang the last bell on their third day; the others watched it.
    expect([p, f, g, h].map((w) => flags().get(id(w), 'title.last_bell'))).toEqual([1, 0, 0, 0]);
    expect(p.journal().deeds).toContain('last_bell');
    expect(lines.filter((l) => l.includes('MISSED'))).toEqual([]);
    expect(stuck).toEqual([]);
  },
  900_000,
);
