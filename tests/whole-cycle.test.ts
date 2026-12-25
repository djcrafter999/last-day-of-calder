import { fileURLToPath } from 'node:url';
import type { EntityId } from '@flagstone-engine/schema';
import { Movement } from '@flagstone-engine/sim';
import { type TestWorld, scenario } from '@flagstone-engine/testkit';
import { expect } from 'vitest';
import { type Crew, nextCycle, playCycle } from '../tools/cycle/play.ts';
import { type Stage, Waker } from '../tools/cycle/waker.ts';
import { NS, whereIs } from './helpers.ts';

const game = fileURLToPath(new URL('..', import.meta.url));
const TOWNSFOLK = ['ada', 'bess', 'bram', 'elias', 'gideon', 'hal', 'lettice', 'maren', 'moll', 'ned', 'osric', 'pip', 'pryce', 'sedge', 'tamsin', 'wren'];

/** Simulated time, never skipped: a waiting waker lets the day pass. */
const simulated = (world: TestWorld, lines: string[]): Stage => {
  const loop = () => world.server.modules.use('loop');
  const wait = async (until: () => boolean) => {
    while (!until()) await world.nextTick();
  };
  return {
    now: () => loop().minutes(),
    loop: () => loop().state().loop,
    until: (_waker, minutes) => wait(() => loop().minutes() >= minutes),
    nextLoop: async () => {
      const n = loop().state().loop;
      await wait(() => loop().state().loop > n);
      await world.advance({ seconds: 2 });
    },
    seconds: (n) => world.advance({ seconds: n }),
    log: (line) => void lines.push(`${loop().state().loop} ${loop().time()} ${line}`),
    beat: async () => undefined,
  };
};

/** Watches every townsperson once a second for one who should be somewhere and is neither there nor walking. */
const watchTown = (world: TestWorld) => {
  const stuck = new Map<string, number>();
  const found: string[] = [];
  const look = () => {
    const loop = world.server.modules.use('loop');
    if (loop.sealed()) return;
    const schedule = world.server.modules.use('schedule');
    for (const npc of TOWNSFOLK) {
      const stop = schedule.stopAt(`${NS}${npc}`, loop.minutes());
      const mark = stop?.place == null ? undefined : schedule.place(stop.place);
      const pos = whereIs(world, npc);
      const e = schedule.entity(`${NS}${npc}`);
      const moving = e !== undefined && (world.instance(`${NS}calder`)?.entities.get(e as EntityId, Movement)?.step ?? null) !== null;
      const there = mark !== undefined && pos !== undefined && pos.floor === mark.floor && Math.max(Math.abs(pos.x - mark.x), Math.abs(pos.y - mark.y)) <= 2;
      const n = stop?.place === null || there || moving ? 0 : (stuck.get(npc) ?? 0) + 1;
      stuck.set(npc, n);
      if (n === 15) found.push(`loop ${loop.state().loop} ${loop.time()}: ${npc} stands at ${pos?.x},${pos?.y},${pos?.floor} instead of ${stop?.place}`);
    }
  };
  return { look, found };
};

scenario(
  'a whole Cycle: four wakers learn everything, mend the seven sorrows, ring the last bell and wake to a new Cycle, with no admin help',
  async (t) => {
    const world = await t.startGame(game);
    const loop = () => world.server.modules.use('loop');
    await world.advance({ seconds: 1 });
    const lines: string[] = [];
    const stage = simulated(world, lines);
    const crew = {} as Crew;
    for (const name of ['rowan', 'ivy', 'juno', 'marlow'] as const) crew[name] = new Waker(await world.bot(name), stage);
    const town = watchTown(world);
    const nextTick = world.nextTick.bind(world);
    let looked = 0;
    world.nextTick = async () => {
      await nextTick();
      if (world.tick - looked >= world.server.world.ticksFor(1000)) {
        looked = world.tick;
        town.look();
      }
    };
    await playCycle(stage, crew);
    expect(loop().sealed()).toBe(true);
    for (const w of Object.values(crew)) expect(w.journal().titles).toEqual(expect.arrayContaining(['last_bell', 'keeper']));
    // The 48 real hours to the next Cycle are the one wait cut short.
    world.command('loop:cycle after 3');
    await nextCycle(stage, crew);
    expect(loop().state()).toMatchObject({ cycle: 2, loop: 1, mended: [] });
    expect(crew.rowan.knows('hal_debt')).toBe(2);
    expect(crew.rowan.knows('quarrel')).toBe(0);
    expect(lines.filter((l) => l.includes('MISSED'))).toEqual([]);
    expect(town.found).toEqual([]);
  },
  900_000,
);
